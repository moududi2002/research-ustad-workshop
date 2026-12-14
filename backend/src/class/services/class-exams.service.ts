// backend/src/class/services/class-exams.service.ts
//
// Exams: many question types (single / multiple choice, true-false, short,
// long, code, file link), random questions and options, negative marking,
// automatic marking and manual evaluation by a teacher. Timed, one attempt
// per student. The time limit and the correct answers are handled on the
// server only.

import { randomBytes } from 'crypto';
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
  CreateExamDto,
  ExamEventDto,
  ExamQuestionDto,
  GradeExamAttemptDto,
  UpdateExamDto,
} from '../dto/class-academic.dto';
import {
  ClassExam,
  ClassExamAttempt,
  ExamAnswer,
  ExamQuestion,
  ManualGrade,
} from '../types/class-assess.types';
import { ClassSessionUser } from '../types/class.types';
import { parseDate, toObjectId } from '../utils/class-academic-helpers';
import {
  attemptQuestions,
  cleanAnswers,
  isBlank,
  markAttempt,
  mergeAnswers,
  pickOptionOrder,
  pickQuestionIds,
  typeOf,
} from '../utils/class-exam-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';
import { ClassFilesService } from './class-files.service';
import { parseFileRef } from '../utils/class-file-helpers';
import { applyEvents, proctorSummary } from '../utils/class-proctor-helpers';
import { avatarOf } from '../utils/class-profile-helpers';
import { throttle } from '../utils/rate-limit';

// Answers are accepted a little after the deadline (network delay).
const SAVE_GRACE_MS = 5 * 1000;
const SUBMIT_GRACE_MS = 30 * 1000;

@Injectable()
export class ClassExamsService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
    private readonly files: ClassFilesService,
  ) {}

  /* ------------------------------------------------------------ shape */

  private toManage(exam: ClassExam) {
    return {
      id: exam._id.toHexString(),
      batchId: exam.batchId.toHexString(),
      title: exam.title,
      description: exam.description,
      status: exam.status,
      startsAt: exam.startsAt ?? null,
      endsAt: exam.endsAt ?? null,
      durationMinutes: exam.durationMinutes,
      totalMarks: exam.totalMarks,
      passMarks: exam.passMarks,
      showAnswers: exam.showAnswers,
      negativeMarking: exam.negativeMarking ?? 0,
      shuffleQuestions: exam.shuffleQuestions === true,
      shuffleOptions: exam.shuffleOptions === true,
      questionPoolSize: exam.questionPoolSize ?? 0,
      monitor: exam.monitor === true,
      violationLimit: exam.violationLimit ?? 0,
      questionCount: exam.questions.length,
      // Only the manage view carries the correct answers.
      questions: exam.questions.map((q) => ({ ...q, type: typeOf(q) })),
    };
  }

  private normalizeQuestions(input: ExamQuestionDto[]): ExamQuestion[] {
    const used = new Set<string>();

    return input.map((question, index) => {
      const label = `Question ${index + 1}`;
      const type = question.type ?? 'single';

      let options: string[] = [];
      let correctIndex = 0;
      let correctIndexes: number[] | undefined;
      let acceptedAnswers: string[] | undefined;

      if (type === 'single' || type === 'multiple') {
        options = (question.options ?? []).map((option) => option.trim());

        if (options.length < 2) {
          throw new BadRequestException(`${label}: add at least two options.`);
        }

        if (options.some((option) => !option)) {
          throw new BadRequestException(`${label}: an option is empty.`);
        }

        if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
          throw new BadRequestException(`${label}: two options are the same.`);
        }
      }

      if (type === 'single') {
        if (question.correctIndex === undefined || question.correctIndex >= options.length) {
          throw new BadRequestException(`${label}: choose the correct option.`);
        }

        correctIndex = question.correctIndex;
      }

      if (type === 'multiple') {
        const picked = Array.from(new Set(question.correctIndexes ?? [])).sort((a, b) => a - b);

        if (!picked.length || picked.some((i) => i >= options.length)) {
          throw new BadRequestException(`${label}: choose the correct options.`);
        }

        correctIndexes = picked;
      }

      if (type === 'truefalse') {
        options = ['True', 'False'];

        if (question.correctIndex === undefined || question.correctIndex > 1) {
          throw new BadRequestException(`${label}: choose True or False.`);
        }

        correctIndex = question.correctIndex;
      }

      if (type === 'short') {
        const list = Array.from(
          new Set((question.acceptedAnswers ?? []).map((a) => a.trim()).filter(Boolean)),
        );

        acceptedAnswers = list.length ? list : undefined;
      }

      let id = question.id && !used.has(question.id) ? question.id : '';

      if (!id) {
        do {
          id = randomBytes(4).toString('hex');
        } while (used.has(id));
      }

      used.add(id);

      const doc: ExamQuestion = {
        id,
        type,
        text: question.text.trim(),
        options,
        correctIndex,
        marks: question.marks,
      };

      const image = question.imageFileId ? '' : question.imageUrl?.trim();
      const explanation = question.explanation?.trim();
      const language = question.language?.trim();

      if (image) doc.imageUrl = image;
      if (question.imageFileId) doc.imageFileId = question.imageFileId;
      if (explanation) doc.explanation = explanation;
      if (type === 'code' && language) doc.language = language;
      if (correctIndexes) doc.correctIndexes = correctIndexes;
      if (type === 'multiple' && question.partialCredit) doc.partialCredit = true;
      if (acceptedAnswers) doc.acceptedAnswers = acceptedAnswers;

      return doc;
    });
  }

  /* ------------------------------------------------------------ files */

  private imageIds(questions: ExamQuestion[]) {
    return questions.map((q) => q.imageFileId).filter(Boolean) as string[];
  }

  // The pictures must be uploaded for this batch (and be free or already
  // belong to this exam).
  private async checkImages(batchId: ObjectId, questions: ExamQuestion[], examId?: ObjectId) {
    for (const id of this.imageIds(questions)) {
      await this.files.check(
        id,
        { purpose: 'exam_question_image', batchId },
        examId ? { type: 'exam', id: examId } : undefined,
      );
    }
  }

  private async bindImages(questions: ExamQuestion[], examId: ObjectId) {
    for (const id of new Set(this.imageIds(questions))) {
      await this.files.bind(new ObjectId(id), { type: 'exam', id: examId });
    }
  }

  // "file:<id>" answers of the file questions.
  private fileAnswerIds(
    questions: ExamQuestion[],
    answers: Record<string, ExamAnswer>,
  ): string[] {
    const ids: string[] = [];

    for (const question of questions) {
      if (typeOf(question) !== 'file') continue;

      const id = parseFileRef(answers[question.id]);

      if (id) ids.push(id);
    }

    return ids;
  }

  // A file answer must be a file this student uploaded for this exam.
  private async vetFileAnswers(
    user: ClassSessionUser,
    exam: ClassExam,
    attempt: ClassExamAttempt,
    questions: ExamQuestion[],
    input: unknown,
  ): Promise<unknown> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return input;

    const out: Record<string, unknown> = { ...(input as Record<string, unknown>) };

    for (const question of questions) {
      if (typeOf(question) !== 'file') continue;
      if (!Object.prototype.hasOwnProperty.call(out, question.id)) continue;

      const value = out[question.id];

      if (typeof value !== 'string' || !/^file:/i.test(value.trim())) continue;

      const id = parseFileRef(value);

      // Looks like a file but is not a valid id: ignore it.
      if (!id) {
        delete out[question.id];
        continue;
      }

      await this.files.check(
        id,
        {
          purpose: 'exam_answer',
          batchId: exam.batchId,
          ownerId: user.id,
          examId: exam._id,
        },
        { type: 'exam_attempt', id: attempt._id },
      );

      out[question.id] = `file:${id}`;
    }

    return out;
  }

  // Total marks of one exam paper. With a random pick every question must
  // be worth the same, so every student's paper has the same total.
  private paperMarks(questions: ExamQuestion[], pool: number) {
    if (pool > 0 && pool < questions.length) {
      const marks = questions[0].marks;

      if (questions.some((q) => q.marks !== marks)) {
        throw new BadRequestException(
          'A random pick needs the same marks for every question.',
        );
      }

      return marks * pool;
    }

    return questions.reduce((sum, question) => sum + question.marks, 0);
  }

  private checkPool(questions: ExamQuestion[], pool: number) {
    if (pool > questions.length) {
      throw new BadRequestException(
        `The random pick (${pool}) cannot be more than the number of questions (${questions.length}).`,
      );
    }
  }

  private assertWindow(startsAt?: Date, endsAt?: Date) {
    if (startsAt && endsAt && endsAt <= startsAt) {
      throw new BadRequestException('The exam must close after it opens.');
    }
  }

  /* ----------------------------------------------------------- manage */

  async list(user: ClassSessionUser, batchId: string) {
    const batch = await this.access.manageableBatch(user, batchId);

    const exams = await this.db
      .exams()
      .find({ batchId: batch._id })
      .sort({ createdAt: -1 })
      .toArray();

    const counts = await this.db
      .examAttempts()
      .aggregate<{ _id: ObjectId; count: number }>([
        { $match: { batchId: batch._id } },
        { $group: { _id: '$examId', count: { $sum: 1 } } },
      ])
      .toArray();

    const countMap = new Map(counts.map((x) => [x._id.toHexString(), x.count]));

    return {
      batch: { id: batch._id.toHexString(), code: batch.code, name: batch.name },
      rows: exams.map((exam) => ({
        ...this.toManage(exam),
        attemptCount: countMap.get(exam._id.toHexString()) ?? 0,
      })),
    };
  }

  private async findForManage(user: ClassSessionUser, id: string) {
    const exam = await this.db.exams().findOne({ _id: toObjectId(id, 'Exam') });

    if (!exam) throw new NotFoundException('Exam not found');

    const batch = await this.access.manageableBatch(user, exam.batchId.toHexString());

    return { exam, batch };
  }

  async get(user: ClassSessionUser, id: string) {
    const { exam } = await this.findForManage(user, id);

    return { exam: this.toManage(exam) };
  }

  async create(
    user: ClassSessionUser,
    batchId: string,
    dto: CreateExamDto,
    ip: string,
  ) {
    const batch = await this.access.manageableBatch(user, batchId);

    const questions = this.normalizeQuestions(dto.questions ?? []);
    await this.checkImages(batch._id, questions);
    const startsAt = parseDate(dto.startsAt) ?? undefined;
    const endsAt = parseDate(dto.endsAt) ?? undefined;

    this.assertWindow(startsAt, endsAt);

    const pool = dto.questionPoolSize ?? 0;

    this.checkPool(questions, pool);

    const totalMarks = this.paperMarks(questions, pool);
    const passMarks = dto.passMarks ?? 0;

    if (passMarks > totalMarks) {
      throw new BadRequestException('Pass marks cannot be more than the total marks.');
    }

    if (dto.status === 'published' && questions.length === 0) {
      throw new BadRequestException('Add at least one question before publishing.');
    }

    const now = new Date();

    const doc = {
      courseId: batch.courseId,
      batchId: batch._id,
      title: dto.title.trim(),
      description: (dto.description ?? '').trim(),
      status: dto.status ?? 'draft',
      startsAt,
      endsAt,
      durationMinutes: dto.durationMinutes,
      questions,
      totalMarks,
      passMarks,
      showAnswers: dto.showAnswers === true,
      negativeMarking: dto.negativeMarking ?? 0,
      shuffleQuestions: dto.shuffleQuestions === true,
      shuffleOptions: dto.shuffleOptions === true,
      questionPoolSize: pool > 0 && pool < questions.length ? pool : 0,
      monitor: dto.monitor === true,
      violationLimit: dto.monitor === true ? dto.violationLimit ?? 0 : 0,
      createdBy: user.id,
      createdAt: now,
      updatedAt: now,
    } as ClassExam;

    const result = await this.db.exams().insertOne(doc);
    doc._id = result.insertedId;

    await this.bindImages(questions, doc._id);

    await this.audit.record({
      action: 'exam.created',
      ...this.audit.actor(user),
      targetType: 'exam',
      targetId: doc._id.toHexString(),
      targetLabel: `${doc.title} (${batch.code})`,
      ip,
    });

    return { exam: this.toManage(doc) };
  }

  async update(
    user: ClassSessionUser,
    id: string,
    dto: UpdateExamDto,
    ip: string,
  ) {
    const { exam, batch } = await this.findForManage(user, id);

    const set: Record<string, any> = { updatedAt: new Date() };
    const unset: Record<string, ''> = {};

    if (dto.title !== undefined) set.title = dto.title.trim();
    if (dto.description !== undefined) set.description = dto.description.trim();
    if (dto.durationMinutes !== undefined) set.durationMinutes = dto.durationMinutes;
    if (dto.showAnswers !== undefined) set.showAnswers = dto.showAnswers;
    if (dto.status !== undefined) set.status = dto.status;

    const startsAt = parseDate(dto.startsAt);
    const endsAt = parseDate(dto.endsAt);

    if (startsAt === null) unset.startsAt = '';
    else if (startsAt) set.startsAt = startsAt;

    if (endsAt === null) unset.endsAt = '';
    else if (endsAt) set.endsAt = endsAt;

    this.assertWindow(
      startsAt === null ? undefined : startsAt ?? exam.startsAt,
      endsAt === null ? undefined : endsAt ?? exam.endsAt,
    );

    if (dto.shuffleQuestions !== undefined) set.shuffleQuestions = dto.shuffleQuestions;
    if (dto.shuffleOptions !== undefined) set.shuffleOptions = dto.shuffleOptions;

    // Monitoring can be changed any time (the log of earlier attempts stays).
    if (dto.monitor !== undefined) set.monitor = dto.monitor;
    if (dto.violationLimit !== undefined) set.violationLimit = dto.violationLimit;

    if (set.monitor === false) set.violationLimit = 0;

    let questions = exam.questions;

    const attempts = await this.db.examAttempts().countDocuments({ examId: exam._id });

    // Once a student has started, the paper and the way it is marked are fixed.
    if (attempts > 0) {
      const sameNegative =
        dto.negativeMarking === undefined ||
        dto.negativeMarking === (exam.negativeMarking ?? 0);
      const samePool =
        dto.questionPoolSize === undefined ||
        dto.questionPoolSize === (exam.questionPoolSize ?? 0);

      if (dto.questions !== undefined) {
        throw new ConflictException(
          'Students have already started this exam, so the questions cannot be changed.',
        );
      }

      if (!sameNegative || !samePool) {
        throw new ConflictException(
          'Students have already started this exam, so the marking rules cannot be changed.',
        );
      }
    }

    if (dto.questions !== undefined) {
      questions = this.normalizeQuestions(dto.questions);
      await this.checkImages(batch._id, questions, exam._id);
      set.questions = questions;
    }

    if (dto.negativeMarking !== undefined) set.negativeMarking = dto.negativeMarking;

    const pool = dto.questionPoolSize ?? exam.questionPoolSize ?? 0;

    this.checkPool(questions, pool);

    if (dto.questionPoolSize !== undefined || dto.questions !== undefined) {
      set.questionPoolSize = pool > 0 && pool < questions.length ? pool : 0;
    }

    set.totalMarks = this.paperMarks(questions, pool);

    const totalMarks = set.totalMarks as number;
    const passMarks = dto.passMarks ?? exam.passMarks;

    if (passMarks > totalMarks) {
      throw new BadRequestException('Pass marks cannot be more than the total marks.');
    }

    if (dto.passMarks !== undefined) set.passMarks = dto.passMarks;

    if ((set.status ?? exam.status) === 'published' && questions.length === 0) {
      throw new BadRequestException('Add at least one question before publishing.');
    }

    await this.db.exams().updateOne(
      { _id: exam._id },
      Object.keys(unset).length ? { $set: set, $unset: unset } : { $set: set },
    );

    if (dto.questions !== undefined) {
      await this.bindImages(questions, exam._id);

      const keep = new Set(this.imageIds(questions));

      await this.files.discardMany(this.imageIds(exam.questions).filter((id) => !keep.has(id)));
    }

    await this.audit.record({
      action: 'exam.updated',
      ...this.audit.actor(user),
      targetType: 'exam',
      targetId: exam._id.toHexString(),
      targetLabel: `${set.title ?? exam.title} (${batch.code})`,
      meta: dto.status ? { status: dto.status } : undefined,
      ip,
    });

    const fresh = await this.db.exams().findOne({ _id: exam._id });

    return { exam: this.toManage(fresh!) };
  }

  async remove(user: ClassSessionUser, id: string, ip: string) {
    const { exam, batch } = await this.findForManage(user, id);

    if (await this.db.examAttempts().countDocuments({ examId: exam._id })) {
      throw new ConflictException(
        'Students have already attempted this exam. Unpublish it instead of deleting.',
      );
    }

    await this.db.exams().deleteOne({ _id: exam._id });
    await this.files.discardMany(this.imageIds(exam.questions));

    await this.audit.record({
      action: 'exam.deleted',
      ...this.audit.actor(user),
      targetType: 'exam',
      targetId: exam._id.toHexString(),
      targetLabel: `${exam.title} (${batch.code})`,
      ip,
    });

    return { success: true };
  }

  // Every enrolled student with the state of their attempt.
  async attempts(user: ClassSessionUser, id: string) {
    const { exam } = await this.findForManage(user, id);

    await this.finalizeExpired(exam);

    const [students, attempts] = await Promise.all([
      this.access.enrolledStudents(exam.batchId),
      this.db.examAttempts().find({ examId: exam._id }).toArray(),
    ]);

    const byUser = new Map(attempts.map((a) => [a.userId.toHexString(), a]));

    const rows = students.map((student) => {
      const attempt = byUser.get(student.userId.toHexString());
      const submitted = Boolean(attempt?.submittedAt);
      const pending = submitted && attempt!.evaluation === 'pending';
      const total = attempt?.totalMarks ?? exam.totalMarks;
      const score = submitted ? attempt!.score ?? 0 : null;

      let pendingCount = 0;

      if (pending) {
        pendingCount = markAttempt(
          exam,
          attemptQuestions(exam, attempt!.questionIds),
          attempt!.answers,
          attempt!.manual,
        ).pendingCount;
      }

      return {
        userId: student.userId.toHexString(),
        fullName: student.fullName,
        studentId: student.studentId,
        avatar: student.avatar,
        state: !attempt
          ? 'not_started'
          : !submitted
            ? 'in_progress'
            : pending
              ? 'needs_review'
              : 'submitted',
        // A score is shown only when nothing is waiting for a teacher.
        score: submitted && !pending ? score : null,
        provisionalScore: pending ? score : null,
        pendingCount,
        percent:
          submitted && !pending && total ? Math.round((score! / total) * 1000) / 10 : null,
        passed:
          submitted && !pending && exam.passMarks > 0 ? score! >= exam.passMarks : null,
        submittedAt: attempt?.submittedAt ?? null,
        autoSubmitted: attempt?.autoSubmitted === true,
        monitorSubmitted: attempt?.monitorSubmitted === true,
        // Monitoring summary (null = nothing recorded).
        monitor: proctorSummary(attempt?.proctor),
      };
    });

    const scores = rows.filter((r) => r.score !== null).map((r) => r.score as number);

    return {
      exam: {
        id: exam._id.toHexString(),
        title: exam.title,
        totalMarks: exam.totalMarks,
        passMarks: exam.passMarks,
      },
      summary: {
        students: rows.length,
        submitted: rows.filter((r) => r.state === 'submitted' || r.state === 'needs_review').length,
        needsReview: rows.filter((r) => r.state === 'needs_review').length,
        average: scores.length
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
          : null,
        highest: scores.length ? Math.max(...scores) : null,
        lowest: scores.length ? Math.min(...scores) : null,
      },
      rows,
    };
  }

  /* ------------------------------------------------- manual evaluation */

  private async submittedAttempt(exam: ClassExam, userId: string) {
    const attempt = await this.db.examAttempts().findOne({
      examId: exam._id,
      userId: toObjectId(userId, 'Student'),
    });

    if (!attempt) throw new NotFoundException('This student did not take the exam.');

    if (!attempt.submittedAt) {
      throw new ConflictException('This student has not submitted the exam yet.');
    }

    return attempt;
  }

  // What one student answered, with the marks so far, for the teacher.
  async attemptDetail(user: ClassSessionUser, id: string, userId: string) {
    const { exam } = await this.findForManage(user, id);

    await this.finalizeExpired(exam);

    const attempt = await this.submittedAttempt(exam, userId);
    const student = await this.db.users().findOne(
      { _id: attempt.userId },
      { projection: { fullName: 1, studentId: 1, avatarV: 1, photoUrl: 1 } },
    );
    const questions = attemptQuestions(exam, attempt.questionIds);
    const marking = markAttempt(exam, questions, attempt.answers, attempt.manual);
    const infos = await this.files.infoMap(this.fileAnswerIds(questions, attempt.answers));

    return {
      exam: {
        id: exam._id.toHexString(),
        title: exam.title,
        totalMarks: marking.totalMarks,
        passMarks: exam.passMarks,
        negativeMarking: exam.negativeMarking ?? 0,
      },
      student: {
        userId,
        fullName: student?.fullName ?? 'Student',
        studentId: attempt.studentId ?? student?.studentId ?? null,
        avatar: student ? avatarOf(student) : null,
      },
      submittedAt: attempt.submittedAt,
      autoSubmitted: attempt.autoSubmitted === true,
      monitorSubmitted: attempt.monitorSubmitted === true,
      monitor: this.proctorDetail(exam, attempt),
      evaluation: attempt.evaluation === 'pending' ? 'pending' : 'done',
      score: attempt.score ?? 0,
      pendingCount: marking.pendingCount,
      questions: questions.map((question) => {
        const outcome = marking.outcomes[question.id];
        const answer = attempt.answers[question.id];
        const manual = attempt.manual?.[question.id];

        return {
          id: question.id,
          type: typeOf(question),
          text: question.text,
          imageUrl: question.imageUrl ?? null,
          imageFileId: question.imageFileId ?? null,
          marks: question.marks,
          options: question.options,
          language: question.language ?? null,
          correctIndex: question.correctIndex,
          correctIndexes: question.correctIndexes ?? [],
          acceptedAnswers: question.acceptedAnswers ?? [],
          explanation: question.explanation ?? '',
          answer: isBlank(answer) ? null : answer,
          // An uploaded file answer: name and size for the download button.
          answerFile: infos.get(parseFileRef(answer) ?? '') ?? null,
          // Marked by the system (null = waiting for the teacher).
          earned: outcome.earned,
          correct: outcome.correct,
          graded: Boolean(manual),
          feedback: manual?.feedback ?? '',
          // A written answer nobody has marked yet.
          needsGrading: outcome.earned === null,
        };
      }),
    };
  }

  // Saves the teacher's marks. Any question can be marked (this also
  // overrides an automatic mark); written ones must be marked to finish.
  async grade(
    user: ClassSessionUser,
    id: string,
    userId: string,
    dto: GradeExamAttemptDto,
    ip: string,
  ) {
    const { exam, batch } = await this.findForManage(user, id);

    await this.finalizeExpired(exam);

    const attempt = await this.submittedAttempt(exam, userId);
    const questions = attemptQuestions(exam, attempt.questionIds);
    const byId = new Map(questions.map((q, index) => [q.id, { q, index }]));

    const manual: Record<string, ManualGrade> = { ...(attempt.manual ?? {}) };

    for (const grade of dto.grades) {
      const entry = byId.get(grade.questionId);

      if (!entry) {
        throw new BadRequestException('One of the questions is not part of this exam paper.');
      }

      if (grade.marks > entry.q.marks) {
        throw new BadRequestException(
          `Question ${entry.index + 1}: marks cannot be more than ${entry.q.marks}.`,
        );
      }

      const feedback = grade.feedback?.trim();

      manual[grade.questionId] = feedback
        ? { marks: grade.marks, feedback }
        : { marks: grade.marks };
    }

    const marking = markAttempt(exam, questions, attempt.answers, manual);
    const now = new Date();

    const set: Record<string, any> = {
      manual,
      score: marking.score,
      totalMarks: marking.totalMarks,
      evaluation: marking.pending ? 'pending' : 'done',
    };

    // The student is told when the result is complete.
    if (!marking.pending) {
      set.gradedBy = user.id;
      set.gradedAt = now;
    }

    await this.db.examAttempts().updateOne({ _id: attempt._id }, { $set: set });

    await this.audit.record({
      action: 'exam.graded',
      ...this.audit.actor(user),
      targetType: 'exam',
      targetId: exam._id.toHexString(),
      targetLabel: `${exam.title} (${batch.code}) · ${attempt.studentId ?? userId}`,
      meta: { score: marking.score, pending: marking.pendingCount },
      ip,
    });

    return this.attemptDetail(user, id, userId);
  }

  /* ----------------------------------------------------------- scoring */

  // Closes an attempt with the saved answers. Safe to call twice.
  private async finalize(
    attempt: ClassExamAttempt,
    exam: ClassExam,
    answers: Record<string, ExamAnswer>,
    auto: boolean,
    byMonitor = false,
  ) {
    const marking = markAttempt(
      exam,
      attemptQuestions(exam, attempt.questionIds),
      answers,
      attempt.manual,
    );

    // Only the first close wins.
    await this.db.examAttempts().updateOne(
      { _id: attempt._id, submittedAt: null },
      {
        $set: {
          answers,
          submittedAt: new Date(),
          score: marking.score,
          totalMarks: marking.totalMarks,
          autoSubmitted: auto,
          ...(byMonitor ? { monitorSubmitted: true } : {}),
          evaluation: marking.pending ? 'pending' : 'done',
        },
      },
    );

    return this.db.examAttempts().findOne({ _id: attempt._id });
  }

  // Attempts whose time ran out without a submit are closed with what was saved.
  async finalizeExpired(exam: ClassExam) {
    const expired = await this.db
      .examAttempts()
      .find({ examId: exam._id, submittedAt: null, deadlineAt: { $lt: new Date() } })
      .toArray();

    for (const attempt of expired) {
      await this.finalize(
        attempt,
        exam,
        cleanAnswers(attemptQuestions(exam, attempt.questionIds), attempt.answers),
        true,
      );
    }
  }

  /* ---------------------------------------------------------- student */

  private async publishedExam(id: string) {
    const exam = await this.db
      .exams()
      .findOne({ _id: toObjectId(id, 'Exam'), status: 'published' });

    if (!exam) throw new NotFoundException('Exam not found');

    return exam;
  }

  async studentList(user: ClassSessionUser, batchId: ObjectId) {
    await this.access.studentEnrollment(user, batchId);

    const now = Date.now();

    const [exams, attempts] = await Promise.all([
      this.db.exams().find({ batchId, status: 'published' }).sort({ createdAt: -1 }).toArray(),
      this.db.examAttempts().find({ batchId, userId: new ObjectId(user.id) }).toArray(),
    ]);

    const mine = new Map(attempts.map((a) => [a.examId.toHexString(), a]));

    return exams.map((exam) => {
      const attempt = mine.get(exam._id.toHexString());
      const expired = attempt && !attempt.submittedAt && attempt.deadlineAt.getTime() < now;
      const submitted = Boolean(attempt?.submittedAt) || expired;
      // A written answer is still waiting for the teacher.
      const pending = Boolean(attempt?.submittedAt) && attempt!.evaluation === 'pending';

      let state: 'upcoming' | 'open' | 'in_progress' | 'closed' | 'submitted';

      if (submitted) state = 'submitted';
      else if (attempt) state = 'in_progress';
      else if (exam.startsAt && exam.startsAt.getTime() > now) state = 'upcoming';
      else if (exam.endsAt && exam.endsAt.getTime() < now) state = 'closed';
      else state = 'open';

      const total = attempt?.totalMarks ?? exam.totalMarks;

      return {
        id: exam._id.toHexString(),
        title: exam.title,
        description: exam.description,
        startsAt: exam.startsAt ?? null,
        endsAt: exam.endsAt ?? null,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
        questionCount:
          exam.questionPoolSize && exam.questionPoolSize < exam.questions.length
            ? exam.questionPoolSize
            : exam.questions.length,
        state,
        pending,
        // Score is shown once the exam is submitted and fully marked.
        score: attempt?.submittedAt && !pending ? attempt.score ?? 0 : null,
        totalForYou: total,
        passed:
          attempt?.submittedAt && !pending && exam.passMarks > 0
            ? (attempt.score ?? 0) >= exam.passMarks
            : null,
      };
    });
  }

  private async startPayload(exam: ClassExam, attempt: ClassExamAttempt) {
    const answerFiles = await this.files.infoMap(
      this.fileAnswerIds(attemptQuestions(exam, attempt.questionIds), attempt.answers),
    );

    return {
      exam: {
        id: exam._id.toHexString(),
        batchId: exam.batchId.toHexString(),
        title: exam.title,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        totalMarks: attempt.totalMarks ?? exam.totalMarks,
        negativeMarking: exam.negativeMarking ?? 0,
        monitor: exam.monitor === true,
        violationLimit: exam.violationLimit ?? 0,
      },
      // The correct answers are never sent.
      questions: attemptQuestions(exam, attempt.questionIds).map((q) => {
        const order = attempt.optionOrder?.[q.id];

        return {
          id: q.id,
          type: typeOf(q),
          text: q.text,
          imageUrl: q.imageUrl ?? null,
          imageFileId: q.imageFileId ?? null,
          // In the order this student sees them.
          options: order ? order.map((i) => q.options[i]) : q.options,
          // The original number of each option shown (for shuffled options).
          ...(order ? { optionIndexes: order } : {}),
          language: q.language ?? null,
          marks: q.marks,
        };
      }),
      answers: attempt.answers,
      // Times away so far (the same number the student is warned with).
      violations: attempt.proctor?.violations ?? 0,
      // Name and size of the uploaded answers, by file id.
      answerFiles: Object.fromEntries(answerFiles),
      startedAt: attempt.startedAt,
      deadlineAt: attempt.deadlineAt,
      serverNow: new Date(),
    };
  }

  async start(user: ClassSessionUser, id: string) {
    const exam = await this.publishedExam(id);

    // Only active students can take an exam.
    await this.access.studentEnrollment(user, exam.batchId, ['active']);

    const now = new Date();
    const userId = new ObjectId(user.id);

    let attempt = await this.db.examAttempts().findOne({ examId: exam._id, userId });

    if (attempt) {
      if (attempt.submittedAt) {
        throw new ConflictException('You have already submitted this exam.');
      }

      if (attempt.deadlineAt.getTime() < now.getTime()) {
        await this.finalize(
          attempt,
          exam,
          cleanAnswers(attemptQuestions(exam, attempt.questionIds), attempt.answers),
          true,
        );
        throw new ConflictException('Your time is over. The exam was submitted automatically.');
      }

      // Opening the exam again (reload, another tab) is written to the log.
      if (exam.monitor === true) {
        const log = applyEvents(attempt.proctor, [{ type: 'resume' }], now);

        await this.db
          .examAttempts()
          .updateOne({ _id: attempt._id, submittedAt: null }, { $set: { proctor: log } });

        attempt.proctor = log;
      }

      return this.startPayload(exam, attempt);
    }

    if (exam.startsAt && exam.startsAt.getTime() > now.getTime()) {
      throw new ForbiddenException('This exam has not started yet.');
    }

    if (exam.endsAt && exam.endsAt.getTime() < now.getTime()) {
      throw new ForbiddenException('This exam is closed.');
    }

    let deadline = now.getTime() + exam.durationMinutes * 60 * 1000;

    if (exam.endsAt) deadline = Math.min(deadline, exam.endsAt.getTime());

    // This student's own paper: which questions, in which order. It is saved
    // now, so reloading the page never changes it.
    const questionIds = pickQuestionIds(exam);
    const optionOrder = pickOptionOrder(exam, questionIds);
    const paper = attemptQuestions(exam, questionIds);

    const doc = {
      examId: exam._id,
      batchId: exam.batchId,
      userId,
      studentId: user.studentId,
      startedAt: now,
      deadlineAt: new Date(deadline),
      answers: {},
      questionIds,
      ...(optionOrder ? { optionOrder } : {}),
      totalMarks: paper.reduce((sum, q) => sum + q.marks, 0),
      submittedAt: null,
    } as ClassExamAttempt;

    try {
      const result = await this.db.examAttempts().insertOne(doc);
      doc._id = result.insertedId;
      attempt = doc;
    } catch (error: any) {
      // Two tabs started it together: use the first attempt.
      if (error?.code !== 11000) throw error;

      attempt = await this.db.examAttempts().findOne({ examId: exam._id, userId });

      if (!attempt) throw error;
    }

    return this.startPayload(exam, attempt);
  }

  // The log a teacher reads: counts, total time away and the newest events.
  private proctorDetail(exam: ClassExam, attempt: ClassExamAttempt) {
    const log = attempt.proctor;

    if (!exam.monitor && !log) return null;

    return {
      enabled: exam.monitor === true,
      limit: exam.violationLimit ?? 0,
      violations: log?.violations ?? 0,
      awaySeconds: log?.awaySeconds ?? 0,
      counts: log?.counts ?? {},
      events: [...(log?.events ?? [])].reverse().map((e) => ({
        at: e.at,
        type: e.type,
        seconds: e.seconds ?? null,
      })),
    };
  }

  // The browser reports that the student left the page, copied or pasted.
  // Only the student's own running attempt can be written to.
  async recordEvents(user: ClassSessionUser, id: string, events: ExamEventDto[]) {
    const exam = await this.publishedExam(id);

    if (exam.monitor !== true) return { recorded: false, monitor: false, finalized: false };

    // A browser sends these in small groups, never hundreds a minute.
    throttle(`exam-events:${user.id}`, 120, 60 * 1000);

    const attempt = await this.myAttempt(user, exam);

    if (attempt.submittedAt) {
      return { recorded: false, monitor: true, finalized: true, violations: attempt.proctor?.violations ?? 0 };
    }

    const questions = attemptQuestions(exam, attempt.questionIds);

    if (Date.now() > attempt.deadlineAt.getTime() + SAVE_GRACE_MS) {
      await this.finalize(attempt, exam, cleanAnswers(questions, attempt.answers), true);

      return { recorded: false, monitor: true, finalized: true, violations: attempt.proctor?.violations ?? 0 };
    }

    const log = applyEvents(attempt.proctor, events, new Date());

    const written = await this.db
      .examAttempts()
      .updateOne({ _id: attempt._id, submittedAt: null }, { $set: { proctor: log } });

    if ((written as { matchedCount?: number }).matchedCount === 0) {
      return { recorded: false, monitor: true, finalized: true, violations: log.violations };
    }

    const limit = exam.violationLimit ?? 0;

    // Too many times away: the exam is submitted with what was saved.
    if (limit > 0 && log.violations >= limit) {
      attempt.proctor = log;
      await this.finalize(attempt, exam, cleanAnswers(questions, attempt.answers), true, true);

      return { recorded: true, monitor: true, finalized: true, violations: log.violations, limit };
    }

    return { recorded: true, monitor: true, finalized: false, violations: log.violations, limit };
  }

  private async myAttempt(user: ClassSessionUser, exam: ClassExam) {
    const attempt = await this.db
      .examAttempts()
      .findOne({ examId: exam._id, userId: new ObjectId(user.id) });

    if (!attempt) throw new NotFoundException('Start the exam first.');

    return attempt;
  }

  async saveAnswers(user: ClassSessionUser, id: string, answers: unknown) {
    const exam = await this.publishedExam(id);
    const attempt = await this.myAttempt(user, exam);
    const questions = attemptQuestions(exam, attempt.questionIds);

    if (attempt.submittedAt) return { saved: false, finalized: true };

    if (Date.now() > attempt.deadlineAt.getTime() + SAVE_GRACE_MS) {
      await this.finalize(attempt, exam, cleanAnswers(questions, attempt.answers), true);

      return { saved: false, finalized: true };
    }

    const vetted = await this.vetFileAnswers(user, exam, attempt, questions, answers);
    const merged = mergeAnswers(questions, attempt.answers, vetted);

    const written = await this.db
      .examAttempts()
      .updateOne({ _id: attempt._id, submittedAt: null }, { $set: { answers: merged } });

    if ((written as { matchedCount?: number }).matchedCount === 0) {
      return { saved: false, finalized: true };
    }

    // Uploaded answers: attach the new ones, delete the ones replaced or cleared.
    const before = this.fileAnswerIds(questions, attempt.answers);
    const after = this.fileAnswerIds(questions, merged);

    for (const id of after.filter((x) => !before.includes(x))) {
      await this.files.bind(new ObjectId(id), { type: 'exam_attempt', id: attempt._id });
    }

    await this.files.discardMany(before.filter((x) => !after.includes(x)));

    return { saved: true, finalized: false };
  }

  private async resultOf(exam: ClassExam, attempt: ClassExamAttempt) {
    const questions = attemptQuestions(exam, attempt.questionIds);
    const marking = markAttempt(exam, questions, attempt.answers, attempt.manual);
    const pending = attempt.evaluation === 'pending';
    const score = attempt.score ?? 0;
    const total = attempt.totalMarks ?? marking.totalMarks;
    const closed = Boolean(exam.endsAt) && exam.endsAt!.getTime() < Date.now();
    const infos = await this.files.infoMap(this.fileAnswerIds(questions, attempt.answers));

    return {
      exam: { id: exam._id.toHexString(), batchId: exam.batchId.toHexString(), title: exam.title },
      // Waiting for a teacher: no final score yet.
      pending,
      pendingCount: marking.pendingCount,
      score: pending ? null : score,
      provisionalScore: pending ? score : null,
      totalMarks: total,
      percent: pending ? null : total ? Math.round((score / total) * 1000) / 10 : 0,
      passed: pending ? null : exam.passMarks > 0 ? score >= exam.passMarks : null,
      submittedAt: attempt.submittedAt,
      autoSubmitted: attempt.autoSubmitted === true,
      // Correct answers only when the teacher allows it and the exam has an
      // end time that is over (otherwise answers could be passed on).
      review:
        !pending && exam.showAnswers && closed
          ? questions.map((q) => {
              const answer = attempt.answers[q.id];
              const outcome = marking.outcomes[q.id];
              const manual = attempt.manual?.[q.id];

              return {
                id: q.id,
                type: typeOf(q),
                text: q.text,
                imageUrl: q.imageUrl ?? null,
                imageFileId: q.imageFileId ?? null,
                options: q.options,
                marks: q.marks,
                language: q.language ?? null,
                yourAnswer: isBlank(answer) ? null : answer,
                yourFile: infos.get(parseFileRef(answer) ?? '') ?? null,
                correctIndex: q.correctIndex,
                correctIndexes: q.correctIndexes ?? [],
                acceptedAnswers: q.acceptedAnswers ?? [],
                explanation: q.explanation ?? '',
                correct: outcome.correct,
                earned: outcome.earned ?? 0,
                feedback: manual?.feedback ?? '',
              };
            })
          : null,
      // What the teacher wrote, shown even when the answers stay hidden.
      teacherFeedback: pending
        ? []
        : questions
            .filter((q) => attempt.manual?.[q.id]?.feedback)
            .map((q) => ({
              id: q.id,
              text: q.text,
              marks: q.marks,
              earned: marking.outcomes[q.id].earned ?? 0,
              feedback: attempt.manual![q.id].feedback as string,
            })),
    };
  }

  async submit(user: ClassSessionUser, id: string, answers: unknown) {
    const exam = await this.publishedExam(id);
    const attempt = await this.myAttempt(user, exam);

    if (attempt.submittedAt) return this.resultOf(exam, attempt);

    const questions = attemptQuestions(exam, attempt.questionIds);
    const late = Date.now() > attempt.deadlineAt.getTime();
    const tooLate = Date.now() > attempt.deadlineAt.getTime() + SUBMIT_GRACE_MS;

    // Last answers are used until the grace time is over.
    const finalAnswers = tooLate
      ? cleanAnswers(questions, attempt.answers)
      : mergeAnswers(questions, attempt.answers, answers);

    const done = await this.finalize(attempt, exam, finalAnswers, late);

    return this.resultOf(exam, done!);
  }

  async result(user: ClassSessionUser, id: string) {
    const exam = await this.publishedExam(id);
    await this.access.studentEnrollment(user, exam.batchId);

    let attempt = await this.myAttempt(user, exam);

    if (!attempt.submittedAt) {
      if (attempt.deadlineAt.getTime() >= Date.now()) {
        throw new ConflictException('You have not submitted this exam yet.');
      }

      attempt = (await this.finalize(
        attempt,
        exam,
        cleanAnswers(attemptQuestions(exam, attempt.questionIds), attempt.answers),
        true,
      ))!;
    }

    return this.resultOf(exam, attempt);
  }
}