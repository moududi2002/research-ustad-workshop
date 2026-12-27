// backend/src/class/services/class-assignments.service.ts
//
// Assignments: what must be handed in (text, file, link or any), limited
// attempts with a history of older versions, and sending work back for
// changes. The teacher gives marks and feedback.
//
// An assignment can also be made of sections (one question each, with its own
// text, files, link or table and its own marks). Students save those answers
// as a draft, part by part, and hand in the draft when everything is there.
//
// Every assignment belongs to its teachers (at first those of the class):
// other teachers never see it. Only an Admin adds or removes teachers.

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import {
  CancelSubmissionDto,
  CreateAssignmentDto,
  GradeSubmissionDto,
  ReturnSubmissionDto,
  SaveDraftDto,
  SubmitAssignmentDto,
  UpdateAssignmentDto,
} from '../dto/class-academic.dto';
import {
  ClassAssignment,
  ClassAssignmentDraft,
  ClassSubmission,
  SubmissionVersion,
} from '../types/class-assess.types';
import {
  answerFileIds,
  answersView,
  assignmentScope,
  assignmentTeachers,
  buildReview,
  buildSections,
  cleanAnswers,
  isHalfStep,
  isSectioned,
  missingInAnswers,
  ownsAssignment,
  structureOf,
  totalMarks,
} from '../utils/class-assignment-sections';
import {
  archiveCurrent,
  attemptsLeft,
  attemptsOf,
  extraAfterReturn,
  missingForType,
  typeOfAssignment,
} from '../utils/class-assignment-helpers';
import { ClassSessionUser } from '../types/class.types';
import { parseDate, toObjectId } from '../utils/class-academic-helpers';
import { normalizeHttpsUrl } from '../utils/class-schedule-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassFilesService } from './class-files.service';
import { ClassFileInfo } from '../types/class-file.types';

// Every file one version of a submission uses.
const versionFiles = (
  v?: Pick<SubmissionVersion, 'fileId' | 'answers'> | null,
): ObjectId[] => (v ? [...(v.fileId ? [v.fileId] : []), ...answerFileIds(v.answers)] : []);

const submissionFiles = (sub?: ClassSubmission | null): ObjectId[] =>
  sub ? [...versionFiles(sub), ...(sub.history ?? []).flatMap(versionFiles)] : [];

@Injectable()
export class ClassAssignmentsService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
    private readonly files: ClassFilesService,
  ) {}

  private toManage(a: ClassAssignment) {
    return {
      id: a._id.toHexString(),
      batchId: a.batchId.toHexString(),
      sessionId: a.sessionId ? a.sessionId.toHexString() : null,
      title: a.title,
      instructions: a.instructions,
      dueAt: a.dueAt,
      maxMarks: a.maxMarks,
      allowLate: a.allowLate,
      type: typeOfAssignment(a),
      maxAttempts: a.maxAttempts ?? 0,
      status: a.status,
      sections: a.sections ?? [],
      noAi: a.noAi === true,
      teacherIds: assignmentTeachers(a),
    };
  }

  // Who can be chosen as the teacher of an assignment, and the classes.
  private async batchPeople(batchId: ObjectId) {
    const [batch, sessions] = await Promise.all([
      this.db.batches().findOne({ _id: batchId }),
      this.db.sessions().find({ batchId }).sort({ startsAt: 1, order: 1 }).toArray(),
    ]);

    const ids = [
      ...(batch?.teacherIds ?? []),
      ...sessions.flatMap((s) => s.teacherIds ?? []),
    ];

    const users = await this.db
      .users()
      .find({ _id: { $in: ids }, role: 'teacher' }, { projection: { fullName: 1 } })
      .sort({ fullName: 1 })
      .toArray();

    return {
      teachers: users.map((u) => ({ id: u._id.toHexString(), name: u.fullName })),
      sessions: sessions.map((s) => ({
        id: s._id.toHexString(),
        title: s.title,
        teacherIds: (s.teacherIds ?? []).map((id) => id.toHexString()),
      })),
    };
  }

  // The teachers of a class, or nobody when no class is chosen.
  private async classTeachers(sessionId?: ObjectId): Promise<string[]> {
    const session = sessionId ? await this.db.sessions().findOne({ _id: sessionId }) : null;

    return (session?.teacherIds ?? []).map((id) => id.toHexString());
  }

  // Only teachers of this batch can be added. Those already on the assignment
  // may stay, even after leaving the batch.
  private async checkTeachers(batchId: ObjectId, ids: string[], current: string[] = []) {
    const { teachers } = await this.batchPeople(batchId);
    const known = new Set([...teachers.map((t) => t.id), ...current]);

    if (ids.some((id) => !known.has(id))) {
      throw new BadRequestException('One of these teachers does not teach this batch.');
    }

    return this.idList(ids);
  }

  private idList(ids: string[]) {
    return [...new Set(ids)].map((id) => new ObjectId(id));
  }

  private checkInstruction(
    user: ClassSessionUser,
    batchId: ObjectId,
    fileId: string,
    assignmentId: ObjectId,
  ) {
    return this.files.check(
      fileId,
      { purpose: 'assignment_instruction', batchId, ownerId: user.id },
      { type: 'assignment', id: assignmentId },
    );
  }

  private async checkSession(batchId: ObjectId, sessionId?: string | null) {
    if (!sessionId) return undefined;

    const id = toObjectId(sessionId, 'Class');
    const session = await this.db.sessions().findOne({ _id: id, batchId });

    if (!session) throw new BadRequestException('That class is not in this batch.');

    return id;
  }

  /* ----------------------------------------------------------- manage */

  async list(user: ClassSessionUser, batchId: string) {
    const batch = await this.access.manageableBatch(user, batchId);

    const [assignments, counts, waiting, students, people] = await Promise.all([
      this.db
        .assignments()
        .find({ batchId: batch._id, ...assignmentScope(user) })
        .sort({ dueAt: -1 })
        .toArray(),
      this.db
        .submissions()
        .aggregate<{ _id: ObjectId; count: number }>([
          { $match: { batchId: batch._id } },
          { $group: { _id: '$assignmentId', count: { $sum: 1 } } },
        ])
        .toArray(),
      this.db
        .submissions()
        .aggregate<{ _id: ObjectId; count: number }>([
          {
            $match: {
              batchId: batch._id,
              marks: { $exists: false },
              returnedAt: { $exists: false },
            },
          },
          { $group: { _id: '$assignmentId', count: { $sum: 1 } } },
        ])
        .toArray(),
      this.access.enrolledStudents(batch._id),
      this.batchPeople(batch._id),
    ]);

    const countMap = new Map(counts.map((x) => [x._id.toHexString(), x.count]));
    const waitingMap = new Map(waiting.map((x) => [x._id.toHexString(), x.count]));
    const infos = await this.files.infoMap(assignments.map((a) => a.instructionFileId));
    const owners = await this.db
      .users()
      .find(
        {
          _id: {
            $in: assignments
              .flatMap(assignmentTeachers)
              .filter((id) => ObjectId.isValid(id))
              .map((id) => new ObjectId(id)),
          },
        },
        { projection: { fullName: 1 } },
      )
      .toArray();
    const ownerName = new Map(owners.map((o) => [o._id.toHexString(), o.fullName]));

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      studentCount: students.length,
      sessions: people.sessions,
      teachers: people.teachers,
      rows: assignments.map((a) => ({
        ...this.toManage(a),
        instructionFile: infos.get(a.instructionFileId?.toHexString() ?? '') ?? null,
        teacherNames: assignmentTeachers(a).map((id) => ownerName.get(id) ?? 'Teacher'),
        submissionCount: countMap.get(a._id.toHexString()) ?? 0,
        waitingCount: waitingMap.get(a._id.toHexString()) ?? 0,
      })),
    };
  }

  private async findForManage(user: ClassSessionUser, id: string) {
    const assignment = await this.db
      .assignments()
      .findOne({ _id: toObjectId(id, 'Assignment') });

    // Another teacher's assignment looks as if it did not exist.
    if (!assignment || !ownsAssignment(user, assignment)) {
      throw new NotFoundException('Assignment not found');
    }

    const batch = await this.access.manageableBatch(user, assignment.batchId.toHexString());

    return { assignment, batch };
  }

  async create(
    user: ClassSessionUser,
    batchId: string,
    dto: CreateAssignmentDto,
    ip: string,
  ) {
    const batch = await this.access.manageableBatch(user, batchId);
    const dueAt = parseDate(dto.dueAt);

    if (!dueAt) throw new BadRequestException('Due date is required.');

    const now = new Date();
    const _id = new ObjectId();
    const sections = buildSections(dto.sections ?? []);
    const sessionId = await this.checkSession(batch._id, dto.sessionId);
    // An Admin chooses. A teacher shares it with the other teachers of the class.
    const teacherIds =
      this.access.isStaffAdmin(user) && dto.teacherIds
        ? await this.checkTeachers(batch._id, dto.teacherIds)
        : this.idList([
            ...(this.access.isStaffAdmin(user) ? [] : [user.id]),
            ...(await this.classTeachers(sessionId)),
          ]);
    const instruction = dto.instructionFileId
      ? await this.checkInstruction(user, batch._id, dto.instructionFileId, _id)
      : null;

    const doc = {
      _id,
      courseId: batch.courseId,
      batchId: batch._id,
      sessionId,
      title: dto.title.trim(),
      instructions: (dto.instructions ?? '').trim(),
      ...(instruction ? { instructionFileId: instruction._id } : {}),
      sections,
      noAi: dto.noAi === true,
      teacherIds,
      dueAt,
      maxMarks: sections.length ? totalMarks(sections) : dto.maxMarks,
      allowLate: dto.allowLate === true,
      type: dto.type ?? 'any',
      maxAttempts: dto.maxAttempts ?? 0,
      status: dto.status ?? 'draft',
      createdBy: user.id,
      createdAt: now,
      updatedAt: now,
    } as ClassAssignment;

    await this.db.assignments().insertOne(doc);
    if (instruction) await this.files.bind(instruction._id, { type: 'assignment', id: _id });

    await this.audit.record({
      action: 'assignment.created',
      ...this.audit.actor(user),
      targetType: 'assignment',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.title} (${batch.code})`,
      ip,
    });

    return { assignment: this.toManage(doc) };
  }

  async update(
    user: ClassSessionUser,
    id: string,
    dto: UpdateAssignmentDto,
    ip: string,
  ) {
    const { assignment, batch } = await this.findForManage(user, id);

    const set: Record<string, any> = { updatedAt: new Date() };
    const unset: Record<string, ''> = {};

    if (dto.title !== undefined) set.title = dto.title.trim();
    if (dto.instructions !== undefined) set.instructions = dto.instructions.trim();
    if (dto.allowLate !== undefined) set.allowLate = dto.allowLate;
    if (dto.status !== undefined) set.status = dto.status;
    if (dto.maxAttempts !== undefined) set.maxAttempts = dto.maxAttempts;
    if (dto.noAi !== undefined) set.noAi = dto.noAi;

    let oldInstruction: ObjectId | undefined;

    if (dto.instructionFileId !== undefined) {
      const current = assignment.instructionFileId?.toHexString() ?? null;

      if (dto.instructionFileId !== current) {
        if (dto.instructionFileId) {
          const file = await this.checkInstruction(
            user,
            batch._id,
            dto.instructionFileId,
            assignment._id,
          );

          await this.files.bind(file._id, { type: 'assignment', id: assignment._id });
          set.instructionFileId = file._id;
        } else {
          unset.instructionFileId = '';
        }

        oldInstruction = assignment.instructionFileId;
      }
    }

    if (dto.sections !== undefined) {
      const sections = buildSections(dto.sections, assignment.sections);

      // Marks and answers point to the sections, so their structure is fixed
      // once somebody handed in. Wording can still be corrected.
      if (
        structureOf(sections) !== structureOf(assignment.sections) &&
        (await this.db.submissions().countDocuments({ assignmentId: assignment._id }))
      ) {
        throw new ConflictException(
          'Students have already submitted. You can still change titles and questions, but not the marks or the answer fields of the sections.',
        );
      }

      set.sections = sections;
    }

    const sectionsNow: ClassAssignment['sections'] = set.sections ?? assignment.sections ?? [];

    if (sectionsNow?.length) set.maxMarks = totalMarks(sectionsNow);

    // The kind of work cannot change once students have handed something in.
    if (dto.type !== undefined && dto.type !== typeOfAssignment(assignment)) {
      if (await this.db.submissions().countDocuments({ assignmentId: assignment._id })) {
        throw new ConflictException(
          'Students have already submitted, so the type of work cannot be changed.',
        );
      }

      set.type = dto.type;
    }

    if (dto.dueAt !== undefined) {
      const dueAt = parseDate(dto.dueAt);
      if (!dueAt) throw new BadRequestException('Due date is required.');
      set.dueAt = dueAt;
    }

    if (dto.maxMarks !== undefined && !sectionsNow?.length) {
      // Lowering the maximum under an already given mark would break the gradebook.
      const over = await this.db.submissions().countDocuments({
        assignmentId: assignment._id,
        marks: { $gt: dto.maxMarks },
      });

      if (over > 0) {
        throw new ConflictException(
          'Some submissions already have more marks than this maximum.',
        );
      }

      set.maxMarks = dto.maxMarks;
    }

    if (dto.sessionId !== undefined) {
      const sessionId = await this.checkSession(batch._id, dto.sessionId);
      if (sessionId) set.sessionId = sessionId;
      else unset.sessionId = '';

      // A teacher moves it to another class: its teachers take the place of
      // those of the old class.
      if (
        !this.access.isStaffAdmin(user) &&
        sessionId?.toHexString() !== assignment.sessionId?.toHexString()
      ) {
        const before = await this.classTeachers(assignment.sessionId);

        set.teacherIds = this.idList([
          user.id,
          ...assignmentTeachers(assignment).filter((t) => !before.includes(t)),
          ...(await this.classTeachers(sessionId)),
        ]);
      }
    }

    if (dto.teacherIds !== undefined && this.access.isStaffAdmin(user)) {
      set.teacherIds = await this.checkTeachers(
        batch._id,
        dto.teacherIds,
        assignmentTeachers(assignment),
      );
    }

    if (set.teacherIds) unset.teacherId = '';

    await this.db.assignments().updateOne(
      { _id: assignment._id },
      Object.keys(unset).length ? { $set: set, $unset: unset } : { $set: set },
    );

    await this.files.discard(oldInstruction);

    await this.audit.record({
      action: 'assignment.updated',
      ...this.audit.actor(user),
      targetType: 'assignment',
      targetId: assignment._id.toHexString(),
      targetLabel: `${set.title ?? assignment.title} (${batch.code})`,
      meta: dto.status ? { status: dto.status } : undefined,
      ip,
    });

    const fresh = await this.db.assignments().findOne({ _id: assignment._id });

    return { assignment: this.toManage(fresh!) };
  }

  async remove(user: ClassSessionUser, id: string, ip: string) {
    const { assignment, batch } = await this.findForManage(user, id);

    if (await this.db.submissions().countDocuments({ assignmentId: assignment._id })) {
      throw new ConflictException(
        'Students have already submitted. Unpublish it instead of deleting.',
      );
    }

    if (await this.db.assignmentDrafts().countDocuments({ assignmentId: assignment._id })) {
      throw new ConflictException(
        'Students have already started writing. Unpublish it instead of deleting.',
      );
    }

    await this.db.assignments().deleteOne({ _id: assignment._id });
    await this.files.discard(assignment.instructionFileId);
    // Files uploaded for it that were never handed in.
    await this.files.discardWhere({ assignmentId: assignment._id });

    await this.audit.record({
      action: 'assignment.deleted',
      ...this.audit.actor(user),
      targetType: 'assignment',
      targetId: assignment._id.toHexString(),
      targetLabel: `${assignment.title} (${batch.code})`,
      ip,
    });

    return { success: true };
  }

  // Every enrolled student with their submission (if any).
  async submissions(user: ClassSessionUser, id: string) {
    const { assignment } = await this.findForManage(user, id);

    const [students, submissions] = await Promise.all([
      this.access.enrolledStudents(assignment.batchId),
      this.db.submissions().find({ assignmentId: assignment._id }).toArray(),
    ]);

    const byUser = new Map(submissions.map((s) => [s.userId.toHexString(), s]));
    const infos = await this.files.infoMap(
      [assignment.instructionFileId, ...submissions.flatMap(submissionFiles)],
    );
    const sections = assignment.sections ?? [];
    const drafts = sections.length
      ? await this.db
          .assignmentDrafts()
          .find({ assignmentId: assignment._id }, { projection: { userId: 1 } })
          .toArray()
      : [];
    const started = new Set(drafts.map((d) => d.userId.toHexString()));

    const rows = students.map((student) => {
      const sub = byUser.get(student.userId.toHexString());

      return {
        userId: student.userId.toHexString(),
        fullName: student.fullName,
        studentId: student.studentId,
        avatar: student.avatar,
        submitted: Boolean(sub),
        // Writing, but nothing handed in yet.
        started: !sub && started.has(student.userId.toHexString()),
        submissionId: sub ? sub._id.toHexString() : null,
        text: sub?.text ?? '',
        link: sub?.link ?? '',
        file: infos.get(sub?.fileId?.toHexString() ?? '') ?? null,
        answers: sub ? answersView(sections, sub.answers, infos) : {},
        submittedAt: sub?.submittedAt ?? null,
        late: sub?.late === true,
        attempt: attemptsOf(sub),
        history: (sub?.history ?? [])
          .map((v) => ({
            attempt: v.attempt,
            text: v.text,
            link: v.link,
            file: infos.get(v.fileId?.toHexString() ?? '') ?? null,
            answers: answersView(sections, v.answers, infos),
            submittedAt: v.submittedAt,
            late: v.late === true,
          }))
          .reverse(),
        returnedAt: sub?.returnedAt ?? null,
        returnNote: sub?.returnedAt ? sub.returnNote ?? '' : '',
        marks: sub?.marks ?? null,
        feedback: sub?.feedback ?? '',
        gradedAt: sub?.gradedAt ?? null,
        review: sub?.review
          ? {
              sections: sub.review.sections,
              feedback: sub.review.feedback,
              savedAt: sub.review.savedAt,
            }
          : null,
        cancelled: sub?.cancelled
          ? {
              at: sub.cancelled.at,
              reason: sub.cancelled.reason,
              sectionIds: sub.cancelled.sectionIds,
            }
          : null,
      };
    });

    const graded = rows.filter((r) => r.marks !== null);

    return {
      assignment: {
        ...this.toManage(assignment),
        instructionFile: infos.get(assignment.instructionFileId?.toHexString() ?? '') ?? null,
      },
      summary: {
        students: rows.length,
        submitted: rows.filter((r) => r.submitted).length,
        graded: graded.length,
      },
      rows,
    };
  }

  async grade(
    user: ClassSessionUser,
    submissionId: string,
    dto: GradeSubmissionDto,
    ip: string,
  ) {
    const submission = await this.db
      .submissions()
      .findOne({ _id: toObjectId(submissionId, 'Submission') });

    if (!submission) throw new NotFoundException('Submission not found');

    const { assignment, batch } = await this.findForManage(
      user,
      submission.assignmentId.toHexString(),
    );

    if (submission.cancelled) {
      throw new ConflictException('This work was cancelled. Undo the cancellation first.');
    }

    // The student may have sent a newer version while the teacher was reading.
    if (dto.attempt !== undefined && dto.attempt !== attemptsOf(submission)) {
      throw new ConflictException('The student sent a new version. Please refresh and read it first.');
    }

    // Another teacher of this assignment (or an Admin) may have marked it too.
    const lastSaved = submission.review?.savedAt ?? submission.gradedAt;

    if (dto.seen !== undefined && dto.seen !== (lastSaved?.toISOString() ?? '')) {
      throw new ConflictException(
        'Someone else has saved marks for this student. Please refresh to see them first.',
      );
    }

    const release = dto.release !== false;
    const graded = submission.marks !== undefined && submission.marks !== null;

    if (!release && graded) {
      throw new ConflictException('The marks are already given. Use "Update marks".');
    }

    const feedback = (dto.feedback ?? '').trim();
    const now = new Date();
    const set: Record<string, unknown> = {};
    let marks = dto.marks ?? 0;

    if (isSectioned(assignment)) {
      const review = buildReview(assignment.sections!, dto.sections ?? [], release);

      marks = review.total;
      set.review = { sections: review.sections, feedback, savedAt: now };
    } else {
      if (!release) throw new BadRequestException('Give the marks.');
      if (dto.marks === undefined) throw new BadRequestException('Marks are required.');
      if (!isHalfStep(marks)) throw new BadRequestException('Use whole or half marks.');
      if (marks > assignment.maxMarks) {
        throw new BadRequestException(`Marks cannot be more than ${assignment.maxMarks}.`);
      }
    }

    if (release) {
      Object.assign(set, { marks, feedback, gradedBy: user.id, gradedAt: now });
    }

    const result = await this.db.submissions().updateOne(
      {
        _id: submission._id,
        submittedAt: submission.submittedAt,
        cancelled: { $exists: false },
        'review.savedAt': submission.review?.savedAt ?? { $exists: false },
        gradedAt: submission.gradedAt ?? { $exists: false },
      },
      {
        $set: set,
        ...(release ? { $unset: { returnedAt: '', returnedBy: '', returnNote: '' } } : {}),
      },
    );

    if (result.matchedCount === 0) {
      throw new ConflictException('This submission changed. Please refresh and try again.');
    }

    // Send this back as `seen` when saving again.
    const seen = now.toISOString();

    if (!release) return { success: true, seen };

    await this.audit.record({
      action: 'assignment.graded',
      ...this.audit.actor(user),
      targetType: 'assignment',
      targetId: assignment._id.toHexString(),
      targetLabel: `${assignment.title} (${batch.code})`,
      meta: { submissionId, marks },
      ip,
    });

    return { success: true, seen };
  }

  /* ---------------------------------------------------------- student */

  private studentView(
    a: ClassAssignment,
    sub?: ClassSubmission | null,
    infos?: Map<string, ClassFileInfo>,
    className?: string,
  ) {
    const now = Date.now();
    const overdue = a.dueAt.getTime() < now;
    const left = attemptsLeft(a, sub);
    const graded = sub?.marks !== undefined && sub?.marks !== null;
    const returned = Boolean(sub?.returnedAt) && !graded;

    let state: 'todo' | 'submitted' | 'graded' | 'returned' | 'missed';

    if (graded) state = 'graded';
    else if (returned) state = 'returned';
    else if (sub) state = 'submitted';
    else if (overdue && !a.allowLate) state = 'missed';
    else state = 'todo';

    // Work sent back for changes may be handed in again after the due date.
    const dateOk = !overdue || a.allowLate || returned;

    return {
      id: a._id.toHexString(),
      batchId: a.batchId.toHexString(),
      className: className ?? null,
      title: a.title,
      instructions: a.instructions,
      instructionFile: infos?.get(a.instructionFileId?.toHexString() ?? '') ?? null,
      sectionCount: a.sections?.length ?? 0,
      noAi: a.noAi === true,
      type: typeOfAssignment(a),
      dueAt: a.dueAt,
      maxMarks: a.maxMarks,
      allowLate: a.allowLate,
      maxAttempts: a.maxAttempts ?? 0,
      attempts: attemptsOf(sub),
      attemptsLeft: left,
      overdue,
      state,
      canSubmit: dateOk && left !== 0 && !graded,
      // Marks and feedback stay hidden until graded.
      submission: sub
        ? {
            attempt: attemptsOf(sub),
            text: sub.text ?? '',
            link: sub.link ?? '',
            file: infos?.get(sub.fileId?.toHexString() ?? '') ?? null,
            submittedAt: sub.submittedAt,
            late: sub.late,
            marks: sub.marks ?? null,
            feedback: graded ? sub.feedback ?? '' : '',
            returnNote: returned ? sub.returnNote ?? '' : '',
            cancelled: sub.cancelled
              ? { reason: sub.cancelled.reason, sectionIds: sub.cancelled.sectionIds }
              : null,
          }
        : null,
    };
  }

  async studentList(user: ClassSessionUser, batchId: ObjectId) {
    await this.access.studentEnrollment(user, batchId);

    const [assignments, subs] = await Promise.all([
      this.db.assignments().find({ batchId, status: 'published' }).sort({ dueAt: 1 }).toArray(),
      this.db.submissions().find({ batchId, userId: new ObjectId(user.id) }).toArray(),
    ]);

    const mine = new Map(subs.map((s) => [s.assignmentId.toHexString(), s]));

    const infos = await this.files.infoMap([
      ...subs.map((s) => s.fileId),
      ...assignments.map((a) => a.instructionFileId),
    ]);

    const drafts = await this.db
      .assignmentDrafts()
      .find({ batchId, userId: new ObjectId(user.id) }, { projection: { assignmentId: 1 } })
      .toArray();
    const started = new Set(drafts.map((d) => d.assignmentId.toHexString()));
    const classes = await this.classNames(assignments);

    return assignments.map((a) => ({
      ...this.studentView(
        a,
        mine.get(a._id.toHexString()),
        infos,
        classes.get(a.sessionId?.toHexString() ?? ''),
      ),
      started: started.has(a._id.toHexString()),
    }));
  }

  private async classNames(assignments: ClassAssignment[]) {
    const ids = assignments.flatMap((a) => (a.sessionId ? [a.sessionId] : []));

    if (!ids.length) return new Map<string, string>();

    const rows = await this.db
      .sessions()
      .find({ _id: { $in: ids } }, { projection: { title: 1 } })
      .toArray();

    return new Map(rows.map((r) => [r._id.toHexString(), r.title]));
  }

  private async publishedAssignment(id: string) {
    const assignment = await this.db
      .assignments()
      .findOne({ _id: toObjectId(id, 'Assignment'), status: 'published' });

    if (!assignment) throw new NotFoundException('Assignment not found');

    return assignment;
  }

  async studentGet(user: ClassSessionUser, id: string) {
    const assignment = await this.publishedAssignment(id);
    await this.access.studentEnrollment(user, assignment.batchId);

    return { assignment: await this.studentDetail(user, assignment) };
  }

  // One assignment with its questions and the student's answers.
  private async studentDetail(user: ClassSessionUser, assignment: ClassAssignment) {
    const key = { assignmentId: assignment._id, userId: new ObjectId(user.id) };
    const [sub, draft, classes] = await Promise.all([
      this.db.submissions().findOne(key),
      this.db.assignmentDrafts().findOne(key),
      this.classNames([assignment]),
    ]);

    const infos = await this.files.infoMap([
      assignment.instructionFileId,
      sub?.fileId,
      ...answerFileIds(sub?.answers),
      ...answerFileIds(draft?.answers),
    ]);

    const view = this.studentView(
      assignment,
      sub,
      infos,
      classes.get(assignment.sessionId?.toHexString() ?? ''),
    );
    const sections = assignment.sections ?? [];

    // While the work can still be changed the draft is shown, otherwise what
    // was handed in.
    const answers = view.canSubmit || !sub ? draft?.answers ?? sub?.answers : sub.answers;

    // Comments of the teacher: after marking, or with work that was sent back.
    const showMarks = view.state === 'graded' && !sub?.cancelled;
    const review =
      showMarks || view.state === 'returned'
        ? Object.fromEntries(
            sections.map((s) => {
              const r = sub?.review?.sections[s.id];

              return [
                s.id,
                { marks: showMarks ? r?.marks ?? null : null, feedback: r?.feedback ?? '' },
              ];
            }),
          )
        : null;

    return {
      ...view,
      sections,
      answers: answersView(sections, answers, infos),
      review,
      draftSavedAt: draft?.updatedAt ?? null,
      // Saved changes that the teacher has not received yet.
      unsent: Boolean(sub && draft && draft.updatedAt > sub.submittedAt),
    };
  }

  // Saves one part of one section (a text, a row of the table, a file ...).
  async saveDraft(user: ClassSessionUser, id: string, dto: SaveDraftDto) {
    throttle(`assignment-draft:${user.id}`, 600, 10 * 60 * 1000);

    const assignment = await this.publishedAssignment(id);

    await this.access.studentEnrollment(user, assignment.batchId, ['active']);

    const section = assignment.sections?.find((s) => s.id === dto.sectionId);

    if (!section) {
      throw new ConflictException('This assignment was changed. Please refresh the page.');
    }

    const userId = new ObjectId(user.id);
    const key = { assignmentId: assignment._id, userId };
    const sub = await this.db.submissions().findOne(key);

    if (!this.studentView(assignment, sub).canSubmit || (sub && sub.marks !== undefined)) {
      throw new ForbiddenException('This assignment can no longer be changed.');
    }

    const at = `answers.${section.id}`;
    const set: Record<string, unknown> = {};
    const unset: Record<string, ''> = {};

    if (dto.text !== undefined) {
      if (section.text === 'off') throw new BadRequestException('This section has no written answer.');
      set[`${at}.text`] = dto.text;
    }

    if (dto.link !== undefined) {
      if (section.link === 'off') throw new BadRequestException('This section has no link.');

      const link = dto.link.trim();
      const safe = link ? normalizeHttpsUrl(link) : '';

      if (link && !safe) throw new BadRequestException('The link must be a valid https:// address.');
      set[`${at}.link`] = safe;
    }

    for (const row of dto.rows ?? []) {
      const { table } = section;

      if (!table || row.index >= table.rowCount || row.cells.length !== table.columns.length) {
        throw new ConflictException('The table was changed. Please refresh the page.');
      }
      set[`${at}.rows.${row.index}`] = row.cells;
    }

    // The draft must exist first, so an uploaded file can belong to it. A new
    // draft of handed-in work starts from the work that was handed in.
    const now = new Date();
    let draft: ClassAssignmentDraft | null;

    try {
      draft = await this.db.assignmentDrafts().findOneAndUpdate(
        key,
        {
          $setOnInsert: {
            batchId: assignment.batchId,
            answers: sub?.answers ?? {},
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true, returnDocument: 'after' },
      );
    } catch (error: any) {
      // Two first saves at the same moment: the other one made it.
      if (error?.code !== 11000) throw error;
      draft = await this.db.assignmentDrafts().findOne(key);
    }

    if (!draft) throw new ConflictException('Please try again.');

    let replaced: ObjectId | undefined;

    if (dto.file) {
      const slot = section.files.find((f) => f.id === dto.file!.slotId);

      if (!slot) throw new ConflictException('This assignment was changed. Please refresh the page.');

      const path = `${at}.files.${slot.id}`;
      const current = draft.answers[section.id]?.files?.[slot.id];

      if (dto.file.fileId) {
        const file = await this.files.check(
          dto.file.fileId,
          {
            purpose: 'assignment_submission',
            batchId: assignment.batchId,
            ownerId: user.id,
            assignmentId: assignment._id,
          },
          { type: 'assignment_draft', id: draft._id },
        );

        if (slot.pdfOnly && file.ext !== 'pdf') {
          throw new BadRequestException(`"${slot.label}" must be a PDF file.`);
        }

        // Kept from now on (unused uploads are deleted after a day).
        await this.files.bind(file._id, { type: 'assignment_draft', id: draft._id });
        set[path] = file._id;
        if (current && !current.equals(file._id)) replaced = current;
      } else {
        unset[path] = '';
        replaced = current;
      }
    }

    if (!Object.keys(set).length && !Object.keys(unset).length) {
      throw new BadRequestException('Nothing to save.');
    }

    await this.db.assignmentDrafts().updateOne(
      { _id: draft._id },
      {
        $set: { ...set, updatedAt: now },
        ...(Object.keys(unset).length ? { $unset: unset } : {}),
      },
    );

    if (replaced) await this.discardUnused([replaced], assignment._id, userId);

    return { savedAt: now };
  }

  // Deletes files that neither the draft nor any version still uses.
  private async discardUnused(ids: ObjectId[], assignmentId: ObjectId, userId: ObjectId) {
    if (!ids.length) return;

    const key = { assignmentId, userId };
    const [sub, draft] = await Promise.all([
      this.db.submissions().findOne(key),
      this.db.assignmentDrafts().findOne(key),
    ]);
    const keep = new Set(
      [...submissionFiles(sub), ...answerFileIds(draft?.answers)].map((f) => f.toHexString()),
    );

    for (const id of ids) {
      if (!keep.has(id.toHexString())) await this.files.discard(id);
    }
  }

  async submit(user: ClassSessionUser, id: string, dto: SubmitAssignmentDto) {
    const assignment = await this.publishedAssignment(id);

    // Only active students can hand in work.
    await this.access.studentEnrollment(user, assignment.batchId, ['active']);

    if (assignment.noAi && dto.agree !== true) {
      throw new BadRequestException('Please confirm that this is your own work, not written by AI.');
    }

    const sectioned = isSectioned(assignment);
    const text = sectioned ? '' : (dto.text ?? '').trim();
    let link = '';

    if (!sectioned && dto.link?.trim()) {
      const safe = normalizeHttpsUrl(dto.link);

      if (!safe) throw new BadRequestException('The link must be a valid https:// address.');

      link = safe;
    }

    // What the teacher asked for (text, file, link or any).
    const missing = sectioned ? null : missingForType(typeOfAssignment(assignment), {
      text,
      link,
      hasFile: Boolean(dto.fileId),
    });

    if (missing) throw new BadRequestException(missing);

    const userId = new ObjectId(user.id);
    const existing = await this.db
      .submissions()
      .findOne({ assignmentId: assignment._id, userId });

    // After grading the work is final, unless the teacher sent it back.
    if (existing && existing.marks !== undefined && existing.marks !== null) {
      throw new ConflictException('This submission is already graded.');
    }

    const returned = Boolean(existing?.returnedAt);
    const now = new Date();
    const late = now.getTime() > assignment.dueAt.getTime();

    if (late && !assignment.allowLate && !returned) {
      throw new ForbiddenException('The due date is over and late submissions are not allowed.');
    }

    // A limited number of attempts.
    const left = attemptsLeft(assignment, existing);

    if (left === 0) {
      throw new ConflictException(
        `You have used all ${assignment.maxAttempts} attempts for this assignment.`,
      );
    }

    // Section by section work: the saved draft is what gets handed in.
    let answers: ClassSubmission['answers'];

    if (sectioned) {
      const draft = await this.db
        .assignmentDrafts()
        .findOne({ assignmentId: assignment._id, userId });

      answers = cleanAnswers(assignment.sections!, draft?.answers ?? existing?.answers ?? {});

      const open = missingInAnswers(assignment.sections!, answers);

      if (open.length) {
        throw new BadRequestException(
          `Not complete yet. ${open.map((o) => `${o.title}: ${o.missing.join('; ')}`).join(' | ')}`,
        );
      }
    }

    // The file must be one this student uploaded for this assignment.
    const submissionId = existing ? existing._id : new ObjectId();
    const file = !sectioned && dto.fileId
      ? await this.files.check(
          dto.fileId,
          {
            purpose: 'assignment_submission',
            batchId: assignment.batchId,
            ownerId: user.id,
            assignmentId: assignment._id,
          },
          { type: 'submission', id: submissionId },
        )
      : null;

    let dropped: ObjectId[] = [];

    if (existing) {
      // The version being replaced moves into the history.
      const archived = archiveCurrent(existing);

      const result = await this.db.submissions().updateOne(
        {
          _id: existing._id,
          marks: { $exists: false },
          submittedAt: existing.submittedAt,
        },
        {
          $set: {
            text,
            link,
            ...(file ? { fileId: file._id } : {}),
            ...(answers ? { answers } : {}),
            submittedAt: now,
            updatedAt: now,
            late: existing.late === true || late,
            attempts: attemptsOf(existing) + 1,
            history: archived.history,
          },
          $unset: {
            ...(file ? {} : { fileId: '' }),
            returnedAt: '',
            returnedBy: '',
            returnNote: '',
          },
        },
      );

      if (result.matchedCount === 0) {
        throw new ConflictException('Your submission changed. Please refresh and try again.');
      }

      dropped = archived.dropped.flatMap(versionFiles);
    } else {
      try {
        await this.db.submissions().insertOne({
          _id: submissionId,
          assignmentId: assignment._id,
          batchId: assignment.batchId,
          userId,
          studentId: user.studentId,
          text,
          link,
          ...(file ? { fileId: file._id } : {}),
          ...(answers ? { answers } : {}),
          submittedAt: now,
          updatedAt: now,
          late,
          attempts: 1,
          history: [],
        } as ClassSubmission);
      } catch (error: any) {
        if (error?.code === 11000) {
          throw new ConflictException('You have already submitted. Please refresh.');
        }
        throw error;
      }
    }

    if (file) await this.files.bind(file._id, { type: 'submission', id: submissionId });

    for (const fileId of answerFileIds(answers)) {
      await this.files.bind(fileId, { type: 'submission', id: submissionId });
    }

    // Older versions keep their files. Only a version that fell out of the
    // history (more than the newest 10) loses its files, and only when
    // nothing else still uses them.
    await this.discardUnused(dropped, assignment._id, userId);

    return { assignment: await this.studentDetail(user, assignment) };
  }

  // The teacher sends a submission back with a note. The student can then
  // hand in a new version (one more attempt is given if the limit is used).
  async returnSubmission(
    user: ClassSessionUser,
    submissionId: string,
    dto: ReturnSubmissionDto,
    ip: string,
  ) {
    const submission = await this.db
      .submissions()
      .findOne({ _id: toObjectId(submissionId, 'Submission') });

    if (!submission) throw new NotFoundException('Submission not found');

    const { assignment, batch } = await this.findForManage(
      user,
      submission.assignmentId.toHexString(),
    );

    const extra = extraAfterReturn(assignment, submission);

    await this.db.submissions().updateOne(
      { _id: submission._id },
      {
        $set: {
          returnedAt: new Date(),
          returnedBy: user.id,
          returnNote: dto.note.trim(),
          updatedAt: new Date(),
          ...(extra > 0 ? { extraAttempts: extra } : {}),
        },
        $unset: { marks: '', feedback: '', gradedBy: '', gradedAt: '', cancelled: '' },
      },
    );

    await this.audit.record({
      action: 'assignment.returned',
      ...this.audit.actor(user),
      targetType: 'assignment',
      targetId: assignment._id.toHexString(),
      targetLabel: `${assignment.title} (${batch.code})`,
      meta: { submissionId },
      ip,
    });

    return { success: true };
  }

  // An answer was written by AI: the whole work is cancelled (0 marks), even
  // when it was only one section.
  async cancelSubmission(
    user: ClassSessionUser,
    submissionId: string,
    dto: CancelSubmissionDto,
    ip: string,
  ) {
    const submission = await this.db
      .submissions()
      .findOne({ _id: toObjectId(submissionId, 'Submission') });

    if (!submission) throw new NotFoundException('Submission not found');

    const { assignment, batch } = await this.findForManage(
      user,
      submission.assignmentId.toHexString(),
    );

    const now = new Date();
    const reason = dto.reason.trim();
    const known = new Set((assignment.sections ?? []).map((s) => s.id));

    await this.db.submissions().updateOne(
      { _id: submission._id },
      {
        $set: {
          marks: 0,
          feedback: `Cancelled: AI-written answer. ${reason}`,
          gradedBy: user.id,
          gradedAt: now,
          updatedAt: now,
          cancelled: {
            at: now,
            by: user.id,
            reason,
            sectionIds: [...new Set(dto.sectionIds ?? [])].filter((id) => known.has(id)),
          },
        },
        $unset: { returnedAt: '', returnedBy: '', returnNote: '' },
      },
    );

    await this.audit.record({
      action: 'assignment.cancelled',
      ...this.audit.actor(user),
      targetType: 'assignment',
      targetId: assignment._id.toHexString(),
      targetLabel: `${assignment.title} (${batch.code})`,
      meta: { submissionId },
      ip,
    });

    return { success: true };
  }

  // Takes a cancellation back. The work waits for marks again.
  async restoreSubmission(user: ClassSessionUser, submissionId: string, ip: string) {
    const submission = await this.db
      .submissions()
      .findOne({ _id: toObjectId(submissionId, 'Submission') });

    if (!submission) throw new NotFoundException('Submission not found');

    const { assignment, batch } = await this.findForManage(
      user,
      submission.assignmentId.toHexString(),
    );

    if (!submission.cancelled) throw new ConflictException('This work is not cancelled.');

    await this.db.submissions().updateOne(
      { _id: submission._id },
      {
        $set: { updatedAt: new Date() },
        $unset: { cancelled: '', marks: '', feedback: '', gradedBy: '', gradedAt: '' },
      },
    );

    await this.audit.record({
      action: 'assignment.restored',
      ...this.audit.actor(user),
      targetType: 'assignment',
      targetId: assignment._id.toHexString(),
      targetLabel: `${assignment.title} (${batch.code})`,
      meta: { submissionId },
      ip,
    });

    return { success: true };
  }
}
