// backend/src/class/utils/class-assignment-helpers.ts
//
// Pure rules of assignments: what a type requires, how many attempts a
// student has left, and the history of older versions.

import {
  AssignmentType,
  ClassAssignment,
  ClassSubmission,
  SubmissionVersion,
} from '../types/class-assess.types';

export const HISTORY_LIMIT = 10;

export const typeOfAssignment = (a: Pick<ClassAssignment, 'type'>): AssignmentType =>
  a.type ?? 'any';

// A message when the hand-in is missing what the type asks for, else null.
export function missingForType(
  type: AssignmentType,
  parts: { text: string; link: string; hasFile: boolean },
): string | null {
  if (type === 'text' && !parts.text) return 'Write your answer.';
  if (type === 'file' && !parts.hasFile) return 'Attach your file.';
  if (type === 'link' && !parts.link) return 'Add the link to your work.';

  if (type === 'any' && !parts.text && !parts.link && !parts.hasFile) {
    return 'Write your answer, add a link or attach a file.';
  }

  return null;
}

export const attemptsOf = (sub?: Pick<ClassSubmission, 'attempts'> | null) =>
  sub ? sub.attempts ?? 1 : 0;

// Total attempts the student may use (null = no limit).
export function attemptsAllowed(
  assignment: Pick<ClassAssignment, 'maxAttempts'>,
  sub?: Pick<ClassSubmission, 'extraAttempts'> | null,
): number | null {
  const max = assignment.maxAttempts ?? 0;

  return max > 0 ? max + (sub?.extraAttempts ?? 0) : null;
}

// Attempts left (null = no limit).
export function attemptsLeft(
  assignment: Pick<ClassAssignment, 'maxAttempts'>,
  sub?: Pick<ClassSubmission, 'attempts' | 'extraAttempts'> | null,
): number | null {
  const allowed = attemptsAllowed(assignment, sub);

  return allowed === null ? null : Math.max(0, allowed - attemptsOf(sub));
}

// The current content becomes the newest history entry. Returns the new
// history (newest HISTORY_LIMIT only) and the entries that fell out.
export function archiveCurrent(
  sub: ClassSubmission,
): { history: SubmissionVersion[]; dropped: SubmissionVersion[] } {
  const entry: SubmissionVersion = {
    attempt: attemptsOf(sub),
    text: sub.text ?? '',
    link: sub.link ?? '',
    ...(sub.fileId ? { fileId: sub.fileId } : {}),
    ...(sub.answers ? { answers: sub.answers } : {}),
    submittedAt: sub.submittedAt,
    late: sub.late === true,
  };

  const all = [...(sub.history ?? []), entry];
  const dropped = all.slice(0, Math.max(0, all.length - HISTORY_LIMIT));

  return { history: all.slice(-HISTORY_LIMIT), dropped };
}

// One more attempt for a returned submission when the limit is reached.
export function extraAfterReturn(
  assignment: Pick<ClassAssignment, 'maxAttempts'>,
  sub: Pick<ClassSubmission, 'attempts' | 'extraAttempts'>,
): number {
  const max = assignment.maxAttempts ?? 0;
  const extra = sub.extraAttempts ?? 0;

  if (max <= 0) return extra;

  return Math.max(extra, attemptsOf(sub) + 1 - max);
}