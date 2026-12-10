// backend/src/class/utils/class-exam-helpers.ts
//
// Pure helpers for exams: question types, answer checking, marking, random
// order. No database here, so every rule can be tested on its own.

import { randomInt } from 'crypto';

import {
  ClassExam,
  ExamAnswer,
  ExamQuestion,
  ExamQuestionType,
  ManualGrade,
  MANUAL_TYPES,
} from '../types/class-assess.types';

export const TEXT_LIMITS = { short: 500, long: 5000, code: 8000, file: 500 } as const;

export const typeOf = (question: ExamQuestion): ExamQuestionType =>
  question.type ?? 'single';

export const hasChoices = (question: ExamQuestion) =>
  ['single', 'multiple', 'truefalse'].includes(typeOf(question));

export const round2 = (value: number) => Math.round(value * 100) / 100;

/* ------------------------------------------------------------ random */

// Fisher-Yates with a secure random source.
export function shuffled<T>(items: readonly T[]): T[] {
  const list = [...items];

  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }

  return list;
}

// Which questions a student gets, and in which order.
export function pickQuestionIds(exam: ClassExam): string[] {
  const all = exam.questions.map((q) => q.id);
  const pool = exam.questionPoolSize ?? 0;

  let ids = all;

  if (pool > 0 && pool < all.length) {
    const chosen = new Set(shuffled(all).slice(0, pool));
    // Keep the teacher's order unless the exam is shuffled anyway.
    ids = all.filter((id) => chosen.has(id));
  }

  return exam.shuffleQuestions ? shuffled(ids) : ids;
}

// Original option numbers in the order shown, per choice question.
export function pickOptionOrder(
  exam: ClassExam,
  questionIds: string[],
): Record<string, number[]> | undefined {
  if (!exam.shuffleOptions) return undefined;

  const order: Record<string, number[]> = {};
  const byId = new Map(exam.questions.map((q) => [q.id, q]));

  for (const id of questionIds) {
    const question = byId.get(id);

    // True / False keeps its natural order.
    if (!question || !['single', 'multiple'].includes(typeOf(question))) continue;

    order[id] = shuffled(question.options.map((_, index) => index));
  }

  return order;
}

/* ----------------------------------------------------------- answers */

const normalizeText = (value: string) =>
  value.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

export type ParsedAnswer =
  | { kind: 'set'; value: ExamAnswer }
  | { kind: 'clear' }
  | { kind: 'ignore' };

// Checks one answer from the browser against its question.
export function parseAnswer(question: ExamQuestion, value: unknown): ParsedAnswer {
  const type = typeOf(question);

  if (value === null) return { kind: 'clear' };

  if (type === 'single' || type === 'truefalse') {
    const count = type === 'truefalse' ? 2 : question.options.length;

    return typeof value === 'number' &&
      Number.isInteger(value) &&
      value >= 0 &&
      value < count
      ? { kind: 'set', value }
      : { kind: 'ignore' };
  }

  if (type === 'multiple') {
    if (!Array.isArray(value)) return { kind: 'ignore' };

    const valid = value.every(
      (item) =>
        typeof item === 'number' &&
        Number.isInteger(item) &&
        item >= 0 &&
        item < question.options.length,
    );

    if (!valid) return { kind: 'ignore' };

    const unique = Array.from(new Set(value as number[])).sort((a, b) => a - b);

    return unique.length ? { kind: 'set', value: unique } : { kind: 'clear' };
  }

  // short / long / code / file: text.
  if (typeof value !== 'string') return { kind: 'ignore' };

  const limit = TEXT_LIMITS[type as keyof typeof TEXT_LIMITS];
  const text = value.slice(0, limit);

  return text.trim() ? { kind: 'set', value: text } : { kind: 'clear' };
}

// Applies the changed answers on top of the saved ones.
export function mergeAnswers(
  questions: ExamQuestion[],
  saved: Record<string, ExamAnswer>,
  input: unknown,
): Record<string, ExamAnswer> {
  const merged = { ...saved };

  if (!input || typeof input !== 'object' || Array.isArray(input)) return merged;

  for (const question of questions) {
    if (!Object.prototype.hasOwnProperty.call(input, question.id)) continue;

    const parsed = parseAnswer(question, (input as Record<string, unknown>)[question.id]);

    if (parsed.kind === 'set') merged[question.id] = parsed.value;
    else if (parsed.kind === 'clear') delete merged[question.id];
  }

  return merged;
}

// Drops answers that are not valid for the question (old data, tampering).
export function cleanAnswers(
  questions: ExamQuestion[],
  input: unknown,
): Record<string, ExamAnswer> {
  return mergeAnswers(questions, {}, input);
}

export function isBlank(answer: ExamAnswer | undefined) {
  if (answer === undefined) return true;
  if (Array.isArray(answer)) return answer.length === 0;
  if (typeof answer === 'string') return !answer.trim();

  return false;
}

/* ----------------------------------------------------------- marking */

export interface QuestionOutcome {
  // null = a teacher still has to mark it.
  earned: number | null;
  // null when it cannot be told automatically.
  correct: boolean | null;
  // true when the mark came from the teacher.
  byTeacher: boolean;
}

export const needsTeacher = (question: ExamQuestion) =>
  MANUAL_TYPES.includes(typeOf(question)) ||
  (typeOf(question) === 'short' && !(question.acceptedAnswers?.length ?? 0));

function penalty(exam: ClassExam, question: ExamQuestion) {
  return round2(question.marks * (exam.negativeMarking ?? 0));
}

export function markQuestion(
  exam: ClassExam,
  question: ExamQuestion,
  answer: ExamAnswer | undefined,
  manual?: ManualGrade,
): QuestionOutcome {
  // A teacher's mark always wins.
  if (manual) {
    return {
      earned: Math.min(question.marks, Math.max(0, manual.marks)),
      correct: null,
      byTeacher: true,
    };
  }

  // Nothing written: nothing to mark, and nothing taken off.
  if (isBlank(answer)) return { earned: 0, correct: null, byTeacher: false };

  const type = typeOf(question);

  if (type === 'single' || type === 'truefalse') {
    const right = answer === question.correctIndex;

    return {
      earned: right ? question.marks : 0 - penalty(exam, question),
      correct: right,
      byTeacher: false,
    };
  }

  if (type === 'multiple') {
    const picked = new Set(answer as number[]);
    const correct = new Set(question.correctIndexes ?? []);
    const rightCount = [...picked].filter((x) => correct.has(x)).length;
    const wrongCount = picked.size - rightCount;
    const exact = wrongCount === 0 && rightCount === correct.size;

    if (exact) return { earned: question.marks, correct: true, byTeacher: false };

    if (question.partialCredit) {
      const share = Math.max(0, (rightCount - wrongCount) / Math.max(1, correct.size));

      return { earned: round2(question.marks * share), correct: false, byTeacher: false };
    }

    return { earned: 0 - penalty(exam, question), correct: false, byTeacher: false };
  }

  if (type === 'short' && question.acceptedAnswers?.length) {
    const given = normalizeText(String(answer));
    const right = question.acceptedAnswers.some((a) => normalizeText(a) === given);

    return {
      earned: right ? question.marks : 0 - penalty(exam, question),
      correct: right,
      byTeacher: false,
    };
  }

  // long, code, file, or a short answer without accepted answers.
  return { earned: null, correct: null, byTeacher: false };
}

export interface AttemptMarking {
  score: number;
  totalMarks: number;
  pending: boolean;
  pendingCount: number;
  outcomes: Record<string, QuestionOutcome>;
}

// Marks a whole attempt. A score below zero is shown as zero.
export function markAttempt(
  exam: ClassExam,
  questions: ExamQuestion[],
  answers: Record<string, ExamAnswer>,
  manual: Record<string, ManualGrade> | undefined,
): AttemptMarking {
  const outcomes: Record<string, QuestionOutcome> = {};
  let sum = 0;
  let pendingCount = 0;

  for (const question of questions) {
    const outcome = markQuestion(exam, question, answers[question.id], manual?.[question.id]);

    outcomes[question.id] = outcome;

    if (outcome.earned === null) pendingCount += 1;
    else sum += outcome.earned;
  }

  return {
    score: Math.max(0, round2(sum)),
    totalMarks: questions.reduce((total, q) => total + q.marks, 0),
    pending: pendingCount > 0,
    pendingCount,
    outcomes,
  };
}

// The questions of an attempt, in the order the student saw them. Older
// attempts have no list: they got every question.
export function attemptQuestions(
  exam: ClassExam,
  questionIds: string[] | undefined,
): ExamQuestion[] {
  if (!questionIds?.length) return exam.questions;

  const byId = new Map(exam.questions.map((q) => [q.id, q]));

  return questionIds
    .map((id) => byId.get(id))
    .filter((q): q is ExamQuestion => Boolean(q));
}