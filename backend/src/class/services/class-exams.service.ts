// backend/src/class/services/class-exams.service.ts
//
// Multiple choice exams: auto graded, timed, one attempt per student.
// The time limit and the correct answers are handled on the server only.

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
  ExamQuestionDto,
  UpdateExamDto,
} from '../dto/class-academic.dto';
import {
  ClassExam,
  ClassExamAttempt,
  ExamQuestion,
} from '../types/class-assess.types';
import { ClassSessionUser } from '../types/class.types';
import { parseDate, toObjectId } from '../utils/class-academic-helpers';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';

// Answers are accepted a little after the deadline (network delay).
const SAVE_GRACE_MS = 5 * 1000;
const SUBMIT_GRACE_MS = 30 * 1000;

@Injectable()
export class ClassExamsService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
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
      questionCount: exam.questions.length,
      // Only the manage view carries the correct answers.
      questions: exam.questions,
    };
  }

  private normalizeQuestions(input: ExamQuestionDto[]): ExamQuestion[] {
    const used = new Set<string>();

    return input.map((question, index) => {
      const options = question.options.map((option) => option.trim());
      const label = `Question ${index + 1}`;

      if (options.some((option) => !option)) {
        throw new BadRequestException(`${label}: an option is empty.`);
      }

      if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
        throw new BadRequestException(`${label}: two options are the same.`);
      }

      if (question.correctIndex >= options.length) {
        throw new BadRequestException(`${label}: choose the correct option.`);
      }

      let id = question.id && !used.has(question.id) ? question.id : '';

      if (!id) {
        do {
          id = randomBytes(4).toString('hex');
        } while (used.has(id));
      }

      used.add(id);

      return {
        id,
        text: question.text.trim(),
        options,
        correctIndex: question.correctIndex,
        marks: question.marks,
      };
    });
  }

  private sumMarks(questions: ExamQuestion[]) {
    return questions.reduce((sum, question) => sum + question.marks, 0);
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
    const startsAt = parseDate(dto.startsAt) ?? undefined;
    const endsAt = parseDate(dto.endsAt) ?? undefined;

    this.assertWindow(startsAt, endsAt);

    const totalMarks = this.sumMarks(questions);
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
      createdBy: user.id,
      createdAt: now,
      updatedAt: now,
    } as ClassExam;

    const result = await this.db.exams().insertOne(doc);
    doc._id = result.insertedId;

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

    let questions = exam.questions;

    if (dto.questions !== undefined) {
      const attempts = await this.db.examAttempts().countDocuments({ examId: exam._id });

      if (attempts > 0) {
        throw new ConflictException(
          'Students have already started this exam, so the questions cannot be changed.',
        );
      }

      questions = this.normalizeQuestions(dto.questions);
      set.questions = questions;
      set.totalMarks = this.sumMarks(questions);
    }

    const totalMarks = set.totalMarks ?? exam.totalMarks;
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

      return {
        userId: student.userId.toHexString(),
        fullName: student.fullName,
        studentId: student.studentId,
        state: !attempt ? 'not_started' : submitted ? 'submitted' : 'in_progress',
        score: submitted ? attempt!.score ?? 0 : null,
        percent:
          submitted && exam.totalMarks
            ? Math.round(((attempt!.score ?? 0) / exam.totalMarks) * 1000) / 10
            : null,
        passed: submitted && exam.passMarks > 0 ? (attempt!.score ?? 0) >= exam.passMarks : null,
        submittedAt: attempt?.submittedAt ?? null,
        autoSubmitted: attempt?.autoSubmitted === true,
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
        submitted: scores.length,
        average: scores.length
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
          : null,
        highest: scores.length ? Math.max(...scores) : null,
        lowest: scores.length ? Math.min(...scores) : null,
      },
      rows,
    };
  }

  /* ----------------------------------------------------------- scoring */

  scoreOf(exam: ClassExam, answers: Record<string, number>) {
    return exam.questions.reduce(
      (sum, question) => sum + (answers[question.id] === question.correctIndex ? question.marks : 0),
      0,
    );
  }

  // Keeps only answers for real questions, with a valid option number.
  private cleanAnswers(exam: ClassExam, input: unknown): Record<string, number> {
    const clean: Record<string, number> = {};

    if (!input || typeof input !== 'object') return clean;

    for (const question of exam.questions) {
      const value = (input as Record<string, unknown>)[question.id];

      if (
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= 0 &&
        value < question.options.length
      ) {
        clean[question.id] = value;
      }
    }

    return clean;
  }

  // Closes an attempt with the saved answers. Safe to call twice.
  private async finalize(
    attempt: ClassExamAttempt,
    exam: ClassExam,
    answers: Record<string, number>,
    auto: boolean,
  ) {
    const score = this.scoreOf(exam, answers);

    // Only the first close wins.
    await this.db.examAttempts().updateOne(
      { _id: attempt._id, submittedAt: null },
      {
        $set: {
          answers,
          submittedAt: new Date(),
          score,
          totalMarks: exam.totalMarks,
          autoSubmitted: auto,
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
      await this.finalize(attempt, exam, this.cleanAnswers(exam, attempt.answers), true);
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

      let state: 'upcoming' | 'open' | 'in_progress' | 'closed' | 'submitted';

      if (submitted) state = 'submitted';
      else if (attempt) state = 'in_progress';
      else if (exam.startsAt && exam.startsAt.getTime() > now) state = 'upcoming';
      else if (exam.endsAt && exam.endsAt.getTime() < now) state = 'closed';
      else state = 'open';

      return {
        id: exam._id.toHexString(),
        title: exam.title,
        description: exam.description,
        startsAt: exam.startsAt ?? null,
        endsAt: exam.endsAt ?? null,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
        questionCount: exam.questions.length,
        state,
        // Score is shown once the exam is submitted.
        score: attempt?.submittedAt ? attempt.score ?? 0 : null,
        passed:
          attempt?.submittedAt && exam.passMarks > 0 ? (attempt.score ?? 0) >= exam.passMarks : null,
      };
    });
  }

  private startPayload(exam: ClassExam, attempt: ClassExamAttempt) {
    return {
      exam: {
        id: exam._id.toHexString(),
        batchId: exam.batchId.toHexString(),
        title: exam.title,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        totalMarks: exam.totalMarks,
      },
      // The correct answers are never sent.
      questions: exam.questions.map((q) => ({
        id: q.id,
        text: q.text,
        options: q.options,
        marks: q.marks,
      })),
      answers: attempt.answers,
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
        await this.finalize(attempt, exam, this.cleanAnswers(exam, attempt.answers), true);
        throw new ConflictException('Your time is over. The exam was submitted automatically.');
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

    const doc = {
      examId: exam._id,
      batchId: exam.batchId,
      userId,
      studentId: user.studentId,
      startedAt: now,
      deadlineAt: new Date(deadline),
      answers: {},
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

    if (attempt.submittedAt) return { saved: false, finalized: true };

    if (Date.now() > attempt.deadlineAt.getTime() + SAVE_GRACE_MS) {
      await this.finalize(attempt, exam, this.cleanAnswers(exam, attempt.answers), true);

      return { saved: false, finalized: true };
    }

    const merged = { ...attempt.answers, ...this.cleanAnswers(exam, answers) };

    await this.db
      .examAttempts()
      .updateOne({ _id: attempt._id, submittedAt: null }, { $set: { answers: merged } });

    return { saved: true, finalized: false };
  }

  private async resultOf(exam: ClassExam, attempt: ClassExamAttempt) {
    const score = attempt.score ?? 0;
    const closed = Boolean(exam.endsAt) && exam.endsAt!.getTime() < Date.now();

    return {
      exam: { id: exam._id.toHexString(), batchId: exam.batchId.toHexString(), title: exam.title },
      score,
      totalMarks: exam.totalMarks,
      percent: exam.totalMarks ? Math.round((score / exam.totalMarks) * 1000) / 10 : 0,
      passed: exam.passMarks > 0 ? score >= exam.passMarks : null,
      submittedAt: attempt.submittedAt,
      autoSubmitted: attempt.autoSubmitted === true,
      // Correct answers only when the teacher allows it and the exam has an
      // end time that is over (otherwise answers could be passed on).
      review:
        exam.showAnswers && closed
          ? exam.questions.map((q) => ({
              id: q.id,
              text: q.text,
              options: q.options,
              marks: q.marks,
              yourAnswer: attempt.answers[q.id] ?? null,
              correctIndex: q.correctIndex,
              earned: attempt.answers[q.id] === q.correctIndex ? q.marks : 0,
            }))
          : null,
    };
  }

  async submit(user: ClassSessionUser, id: string, answers: unknown) {
    const exam = await this.publishedExam(id);
    const attempt = await this.myAttempt(user, exam);

    if (attempt.submittedAt) return this.resultOf(exam, attempt);

    const late = Date.now() > attempt.deadlineAt.getTime();
    const tooLate = Date.now() > attempt.deadlineAt.getTime() + SUBMIT_GRACE_MS;

    // Last answers are used until the grace time is over.
    const finalAnswers = tooLate
      ? this.cleanAnswers(exam, attempt.answers)
      : { ...this.cleanAnswers(exam, attempt.answers), ...this.cleanAnswers(exam, answers) };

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

      attempt = (await this.finalize(attempt, exam, this.cleanAnswers(exam, attempt.answers), true))!;
    }

    return this.resultOf(exam, attempt);
  }
}