// backend/src/class/services/class-assignments.service.ts
//
// Assignments: what must be handed in (text, file, link or any), limited
// attempts with a history of older versions, and sending work back for
// changes. The teacher gives marks and feedback.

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
  CreateAssignmentDto,
  GradeSubmissionDto,
  ReturnSubmissionDto,
  SubmitAssignmentDto,
  UpdateAssignmentDto,
} from '../dto/class-academic.dto';
import { ClassAssignment, ClassSubmission } from '../types/class-assess.types';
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
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassFilesService } from './class-files.service';
import { ClassFileInfo } from '../types/class-file.types';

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
    };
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

    const [assignments, counts, students] = await Promise.all([
      this.db.assignments().find({ batchId: batch._id }).sort({ dueAt: -1 }).toArray(),
      this.db
        .submissions()
        .aggregate<{ _id: ObjectId; count: number }>([
          { $match: { batchId: batch._id } },
          { $group: { _id: '$assignmentId', count: { $sum: 1 } } },
        ])
        .toArray(),
      this.access.enrolledStudents(batch._id),
    ]);

    const countMap = new Map(counts.map((x) => [x._id.toHexString(), x.count]));

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      studentCount: students.length,
      rows: assignments.map((a) => ({
        ...this.toManage(a),
        submissionCount: countMap.get(a._id.toHexString()) ?? 0,
      })),
    };
  }

  private async findForManage(user: ClassSessionUser, id: string) {
    const assignment = await this.db
      .assignments()
      .findOne({ _id: toObjectId(id, 'Assignment') });

    if (!assignment) throw new NotFoundException('Assignment not found');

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

    const doc = {
      courseId: batch.courseId,
      batchId: batch._id,
      sessionId: await this.checkSession(batch._id, dto.sessionId),
      title: dto.title.trim(),
      instructions: (dto.instructions ?? '').trim(),
      dueAt,
      maxMarks: dto.maxMarks,
      allowLate: dto.allowLate === true,
      type: dto.type ?? 'any',
      maxAttempts: dto.maxAttempts ?? 0,
      status: dto.status ?? 'draft',
      createdBy: user.id,
      createdAt: now,
      updatedAt: now,
    } as ClassAssignment;

    const result = await this.db.assignments().insertOne(doc);
    doc._id = result.insertedId;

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

    if (dto.maxMarks !== undefined) {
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
    }

    await this.db.assignments().updateOne(
      { _id: assignment._id },
      Object.keys(unset).length ? { $set: set, $unset: unset } : { $set: set },
    );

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

    await this.db.assignments().deleteOne({ _id: assignment._id });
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
      submissions.flatMap((s) => [s.fileId, ...(s.history ?? []).map((v) => v.fileId)]),
    );

    const rows = students.map((student) => {
      const sub = byUser.get(student.userId.toHexString());

      return {
        userId: student.userId.toHexString(),
        fullName: student.fullName,
        studentId: student.studentId,
        avatar: student.avatar,
        submitted: Boolean(sub),
        submissionId: sub ? sub._id.toHexString() : null,
        text: sub?.text ?? '',
        link: sub?.link ?? '',
        file: infos.get(sub?.fileId?.toHexString() ?? '') ?? null,
        submittedAt: sub?.submittedAt ?? null,
        late: sub?.late === true,
        attempt: attemptsOf(sub),
        history: (sub?.history ?? [])
          .map((v) => ({
            attempt: v.attempt,
            text: v.text,
            link: v.link,
            file: infos.get(v.fileId?.toHexString() ?? '') ?? null,
            submittedAt: v.submittedAt,
            late: v.late === true,
          }))
          .reverse(),
        returnedAt: sub?.returnedAt ?? null,
        returnNote: sub?.returnedAt ? sub.returnNote ?? '' : '',
        marks: sub?.marks ?? null,
        feedback: sub?.feedback ?? '',
        gradedAt: sub?.gradedAt ?? null,
      };
    });

    const graded = rows.filter((r) => r.marks !== null);

    return {
      assignment: this.toManage(assignment),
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

    if (dto.marks > assignment.maxMarks) {
      throw new BadRequestException(`Marks cannot be more than ${assignment.maxMarks}.`);
    }

    await this.db.submissions().updateOne(
      { _id: submission._id },
      {
        $set: {
          marks: dto.marks,
          feedback: (dto.feedback ?? '').trim(),
          gradedBy: user.id,
          gradedAt: new Date(),
        },
        $unset: { returnedAt: '', returnedBy: '', returnNote: '' },
      },
    );

    await this.audit.record({
      action: 'assignment.graded',
      ...this.audit.actor(user),
      targetType: 'assignment',
      targetId: assignment._id.toHexString(),
      targetLabel: `${assignment.title} (${batch.code})`,
      meta: { submissionId, marks: dto.marks },
      ip,
    });

    return { success: true };
  }

  /* ---------------------------------------------------------- student */

  private studentView(
    a: ClassAssignment,
    sub?: ClassSubmission | null,
    infos?: Map<string, ClassFileInfo>,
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
      title: a.title,
      instructions: a.instructions,
      type: typeOfAssignment(a),
      dueAt: a.dueAt,
      maxMarks: a.maxMarks,
      allowLate: a.allowLate,
      maxAttempts: a.maxAttempts ?? 0,
      attempts: attemptsOf(sub),
      attemptsLeft: left,
      overdue,
      state,
      canSubmit: dateOk && left !== 0,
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

    const infos = await this.files.infoMap(subs.map((s) => s.fileId));

    return assignments.map((a) => this.studentView(a, mine.get(a._id.toHexString()), infos));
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

    const sub = await this.db
      .submissions()
      .findOne({ assignmentId: assignment._id, userId: new ObjectId(user.id) });

    const infos = await this.files.infoMap([sub?.fileId]);

    return { assignment: this.studentView(assignment, sub, infos) };
  }

  async submit(user: ClassSessionUser, id: string, dto: SubmitAssignmentDto) {
    const assignment = await this.publishedAssignment(id);

    // Only active students can hand in work.
    await this.access.studentEnrollment(user, assignment.batchId, ['active']);

    const text = (dto.text ?? '').trim();
    let link = '';

    if (dto.link?.trim()) {
      const safe = normalizeHttpsUrl(dto.link);

      if (!safe) throw new BadRequestException('The link must be a valid https:// address.');

      link = safe;
    }

    // What the teacher asked for (text, file, link or any).
    const missing = missingForType(typeOfAssignment(assignment), {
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

    // The file must be one this student uploaded for this assignment.
    const submissionId = existing ? existing._id : new ObjectId();
    const file = dto.fileId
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

      dropped = archived.dropped.flatMap((v) => (v.fileId ? [v.fileId] : []));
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

    // Older versions keep their files. Only a version that fell out of the
    // history (more than the newest 10) loses its file, and only when no
    // remaining version still uses it.
    if (dropped.length) {
      const sub = await this.db.submissions().findOne({ _id: submissionId });
      const keep = new Set(
        [sub?.fileId, ...(sub?.history ?? []).map((v) => v.fileId)]
          .filter(Boolean)
          .map((f) => (f as ObjectId).toHexString()),
      );

      for (const fileId of dropped) {
        if (!keep.has(fileId.toHexString())) await this.files.discard(fileId);
      }
    }

    const sub = await this.db.submissions().findOne({ assignmentId: assignment._id, userId });
    const infos = await this.files.infoMap([sub?.fileId]);

    return { assignment: this.studentView(assignment, sub, infos) };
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
        $unset: { marks: '', feedback: '', gradedBy: '', gradedAt: '' },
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
}