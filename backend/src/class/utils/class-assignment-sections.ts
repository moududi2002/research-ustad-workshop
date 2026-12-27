// backend/src/class/utils/class-assignment-sections.ts
//
// Pure rules of section by section assignments: the shape of the sections,
// what is still missing in the answers, marks per section, and which teachers
// an assignment belongs to.

import { BadRequestException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { ObjectId } from 'mongodb';

import {
  AnswerMode,
  AssignmentSection,
  ClassAssignment,
  SectionAnswer,
  SectionAnswers,
  SectionReview,
} from '../types/class-assess.types';
import { ClassFileInfo } from '../types/class-file.types';
import { ClassSessionUser } from '../types/class.types';

const newId = () => `s${randomBytes(5).toString('hex')}`;

export const isSectioned = (a: Pick<ClassAssignment, 'sections'>) =>
  (a.sections?.length ?? 0) > 0;

/* ------------------------------------------------------------- teachers */

const isAdmin = (user: Pick<ClassSessionUser, 'role'>) =>
  user.role === 'admin' || user.role === 'super_admin';

type Owned = Pick<ClassAssignment, 'teacherIds' | 'teacherId' | 'createdBy'>;

// The teachers of an assignment. Older ones have a single teacherId, or
// nothing: then it is the one who made it.
export function assignmentTeachers(a: Owned): string[] {
  if (a.teacherIds) return a.teacherIds.map((id) => id.toHexString());
  if (a.teacherId !== undefined) return a.teacherId ? [a.teacherId.toHexString()] : [];

  return a.createdBy ? [a.createdBy] : [];
}

// Admins see every assignment, a teacher only those they are on.
export const ownsAssignment = (user: Pick<ClassSessionUser, 'id' | 'role'>, a: Owned) =>
  isAdmin(user) || (user.role === 'teacher' && assignmentTeachers(a).includes(user.id));

// The same rule as a database filter.
export function assignmentScope(user: Pick<ClassSessionUser, 'id' | 'role'>): Record<string, unknown> {
  if (isAdmin(user)) return {};

  const me = new ObjectId(user.id);
  const older = { teacherIds: { $exists: false } };

  return {
    $or: [
      { teacherIds: me },
      { ...older, teacherId: me },
      { ...older, teacherId: { $exists: false }, createdBy: user.id },
    ],
  };
}

/* ------------------------------------------------------------- shape */

export interface SectionInput {
  id?: string;
  title: string;
  question: string;
  marks: number;
  text: AnswerMode;
  link: AnswerMode;
  files: { id?: string; label: string; required: boolean; pdfOnly: boolean }[];
  table?: { columns: string[]; rowCount: number; rowLabel: string } | null;
}

// Clean sections with stable ids. Known ids are kept, all others are new.
export function buildSections(
  input: SectionInput[],
  existing: AssignmentSection[] = [],
): AssignmentSection[] {
  const known = new Map(existing.map((s) => [s.id, s]));
  const used = new Set<string>();

  const sections = input.map((raw, index) => {
    const before = raw.id && !used.has(raw.id) ? known.get(raw.id) : undefined;
    const id = before?.id ?? newId();
    const slots = new Set(before?.files.map((f) => f.id));

    used.add(id);

    const section: AssignmentSection = {
      id,
      title: raw.title.trim(),
      question: raw.question.trim(),
      marks: raw.marks,
      text: raw.text,
      link: raw.link,
      files: raw.files.map((f) => {
        const slotId = f.id && slots.delete(f.id) ? f.id : newId();

        return { id: slotId, label: f.label.trim(), required: f.required, pdfOnly: f.pdfOnly };
      }),
    };

    if (raw.table) {
      section.table = {
        columns: raw.table.columns.map((c) => c.trim()),
        rowCount: raw.table.rowCount,
        rowLabel: raw.table.rowLabel.trim(),
      };
    }

    const empty =
      !section.title ||
      section.files.some((f) => !f.label) ||
      (section.table && (!section.table.rowLabel || section.table.columns.some((c) => !c)));

    if (empty) throw new BadRequestException(`Section ${index + 1} has an empty name.`);

    if (section.text === 'off' && section.link === 'off' && !section.files.length && !section.table) {
      throw new BadRequestException(
        `Section ${index + 1} needs at least one way to answer (text, link, file or table).`,
      );
    }

    return section;
  });

  if (sections.length && totalMarks(sections) < 1) {
    throw new BadRequestException('The sections need at least 1 mark in total.');
  }

  return sections;
}

export const totalMarks = (sections: AssignmentSection[]) =>
  sections.reduce((sum, s) => sum + s.marks, 0);

// Everything that may not change after students handed in. Titles, questions
// and labels may still be corrected.
export const structureOf = (sections: AssignmentSection[] = []) =>
  JSON.stringify(
    sections.map((s) => [
      s.id,
      s.marks,
      s.text,
      s.link,
      s.files.map((f) => [f.id, f.required, f.pdfOnly]),
      s.table ? [s.table.columns.length, s.table.rowCount] : null,
    ]),
  );

/* ----------------------------------------------------------- answers */

const cellsOf = (section: AssignmentSection, answer: SectionAnswer | undefined, row: number) =>
  section.table!.columns.map((_, i) => answer?.rows?.[String(row)]?.[i] ?? '');

// What is still missing before the work can be handed in, in plain words.
export function missingInSection(section: AssignmentSection, answer?: SectionAnswer): string[] {
  const missing: string[] = [];
  const files = answer?.files ?? {};

  if (section.text === 'required' && !answer?.text?.trim()) missing.push('Write your answer');
  if (section.link === 'required' && !answer?.link?.trim()) missing.push('Add the link');

  for (const slot of section.files) {
    if (slot.required && !files[slot.id]) missing.push(`Upload "${slot.label}"`);
  }

  // The table may also come as a file.
  if (section.table && !section.files.some((slot) => files[slot.id])) {
    const open: number[] = [];

    for (let row = 0; row < section.table.rowCount; row += 1) {
      if (cellsOf(section, answer, row).some((cell) => !cell.trim())) open.push(row + 1);
    }

    if (open.length) {
      missing.push(
        `Fill in every box of ${section.table.rowLabel} ${open.join(', ')}${
          section.files.length ? ' (or upload the table as a file)' : ''
        }`,
      );
    }
  }

  return missing;
}

export function missingInAnswers(sections: AssignmentSection[], answers: SectionAnswers) {
  return sections
    .map((s) => ({ sectionId: s.id, title: s.title, missing: missingInSection(s, answers[s.id]) }))
    .filter((s) => s.missing.length > 0);
}

// Only what belongs to the sections as they are now.
export function cleanAnswers(sections: AssignmentSection[], answers: SectionAnswers): SectionAnswers {
  const out: SectionAnswers = {};

  for (const section of sections) {
    const answer = answers[section.id];

    if (!answer) continue;

    const files = Object.fromEntries(
      section.files.flatMap((slot) =>
        answer.files?.[slot.id] ? [[slot.id, answer.files[slot.id]]] : [],
      ),
    );

    const rows: Record<string, string[]> = {};

    for (let row = 0; row < (section.table?.rowCount ?? 0); row += 1) {
      const cells = cellsOf(section, answer, row);

      if (cells.some((c) => c.trim())) rows[String(row)] = cells;
    }

    out[section.id] = {
      ...(section.text !== 'off' && answer.text ? { text: answer.text } : {}),
      ...(section.link !== 'off' && answer.link ? { link: answer.link } : {}),
      ...(Object.keys(files).length ? { files } : {}),
      ...(Object.keys(rows).length ? { rows } : {}),
    };
  }

  return out;
}

export const answerFileIds = (answers?: SectionAnswers | null): ObjectId[] =>
  Object.values(answers ?? {}).flatMap((a) => Object.values(a.files ?? {}));

// What the browser gets: every section, with file names and full rows.
export function answersView(
  sections: AssignmentSection[],
  answers: SectionAnswers | undefined,
  infos: Map<string, ClassFileInfo>,
) {
  return Object.fromEntries(
    sections.map((section) => {
      const answer = answers?.[section.id];

      return [
        section.id,
        {
          text: answer?.text ?? '',
          link: answer?.link ?? '',
          files: Object.fromEntries(
            section.files.map((slot) => [
              slot.id,
              infos.get(answer?.files?.[slot.id]?.toHexString() ?? '') ?? null,
            ]),
          ),
          rows: section.table
            ? Array.from({ length: section.table.rowCount }, (_, row) => cellsOf(section, answer, row))
            : [],
        },
      ];
    }),
  );
}

/* ------------------------------------------------------------- marks */

export const isHalfStep = (value: number) => Number.isInteger(value * 2);

// Checks the marks of each section and returns what to store and the total.
export function buildReview(
  sections: AssignmentSection[],
  input: { sectionId: string; marks?: number | null; feedback?: string }[],
  complete: boolean,
): { sections: Record<string, SectionReview>; total: number } {
  const given = new Map(input.map((i) => [i.sectionId, i]));
  const out: Record<string, SectionReview> = {};
  let total = 0;

  for (const section of sections) {
    const item = given.get(section.id);
    const marks = section.marks > 0 ? item?.marks : undefined;
    const feedback = (item?.feedback ?? '').trim();

    if (marks !== undefined && marks !== null) {
      if (marks > section.marks) {
        throw new BadRequestException(`"${section.title}": at most ${section.marks} marks.`);
      }
      if (!isHalfStep(marks)) {
        throw new BadRequestException(`"${section.title}": use whole or half marks.`);
      }

      total += marks;
    } else if (complete && section.marks > 0) {
      throw new BadRequestException(`Give marks for "${section.title}" first.`);
    }

    out[section.id] = {
      ...(marks !== undefined && marks !== null ? { marks } : {}),
      ...(feedback ? { feedback } : {}),
    };
  }

  return { sections: out, total };
}
