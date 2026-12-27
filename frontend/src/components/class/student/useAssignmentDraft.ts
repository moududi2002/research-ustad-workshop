// frontend/src/components/class/student/useAssignmentDraft.ts
//
// Keeps the answers of a section by section assignment and saves them: by
// itself shortly after typing stops, or at once with a Save button. Saves run
// one after the other, and a part that changed again meanwhile stays unsaved.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { apiError } from '@/lib/class/classApi';
import { saveAssignmentDraft, type SectionAnswers } from '@/lib/class/classAssessApi';
import type { FileInfo } from '@/lib/class/classFilesApi';

const AUTO_SAVE_MS = 2500;

export const textKey = (sectionId: string) => `${sectionId}|text`;
export const linkKey = (sectionId: string) => `${sectionId}|link`;
export const rowKey = (sectionId: string, row: number) => `${sectionId}|row|${row}`;

// In a demo (preview for teachers) everything works but nothing is sent.
export function useAssignmentDraft(id: string, initial: SectionAnswers, demo = false) {
  const [answers, setAnswers] = useState(initial);
  // part -> version of its latest change
  const [dirty, setDirty] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState<string[]>([]);
  const [error, setError] = useState('');

  const now = useRef({ answers: initial, dirty: {} as Record<string, number> });
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const version = useRef(0);

  const write = useCallback((next: SectionAnswers) => {
    now.current.answers = next;
    setAnswers(next);
  }, []);

  const mark = useCallback((next: Record<string, number>) => {
    now.current.dirty = next;
    setDirty(next);
  }, []);

  // Saves the given parts (or everything that changed). True when it worked.
  const save = useCallback(
    (only?: string[]): Promise<boolean> => {
      const run = async () => {
        const keys = Object.keys(now.current.dirty).filter((key) => !only || only.includes(key));
        let ok = true;

        for (const key of keys) {
          const [sectionId, part, row] = key.split('|');
          const saved = now.current.dirty[key];
          const answer = now.current.answers[sectionId];

          setSaving((list) => [...list, key]);

          try {
            if (!demo) await saveAssignmentDraft(id, {
              sectionId,
              ...(part === 'text' ? { text: answer.text } : {}),
              ...(part === 'link' ? { link: answer.link } : {}),
              ...(part === 'row' ? { rows: [{ index: Number(row), cells: answer.rows[Number(row)] }] } : {}),
            });

            if (now.current.dirty[key] === saved) {
              const rest = { ...now.current.dirty };

              delete rest[key];
              mark(rest);
            }
            setError('');
          } catch (err) {
            ok = false;
            setError(apiError(err, 'Not saved. Check your internet and press Save again.'));
          } finally {
            setSaving((list) => list.filter((item) => item !== key));
          }
        }

        return ok;
      };

      const result = queue.current.then(run);

      queue.current = result;

      return result;
    },
    [demo, id, mark],
  );

  const touch = useCallback(
    (key: string) => {
      version.current += 1;
      mark({ ...now.current.dirty, [key]: version.current });

      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        // A link that is still being typed waits.
        const ready = Object.keys(now.current.dirty).filter((item) => {
          const [sectionId, part] = item.split('|');
          const link = now.current.answers[sectionId].link.trim();

          return part !== 'link' || !link || /^https:\/\/[^\s.]+\.\S+$/.test(link);
        });

        void save(ready);
      }, AUTO_SAVE_MS);
    },
    [mark, save],
  );

  const setText = useCallback(
    (sectionId: string, field: 'text' | 'link', value: string) => {
      const all = now.current.answers;

      write({ ...all, [sectionId]: { ...all[sectionId], [field]: value } });
      touch(field === 'text' ? textKey(sectionId) : linkKey(sectionId));
    },
    [touch, write],
  );

  const setCell = useCallback(
    (sectionId: string, row: number, column: number, value: string) => {
      const all = now.current.answers;
      const rows = all[sectionId].rows.map((cells, i) =>
        i === row ? cells.map((cell, j) => (j === column ? value : cell)) : cells,
      );

      write({ ...all, [sectionId]: { ...all[sectionId], rows } });
      touch(rowKey(sectionId, row));
    },
    [touch, write],
  );

  // A file is saved at once. When that fails the old one is shown again.
  const setFile = useCallback(
    async (sectionId: string, slotId: string, file: FileInfo | null) => {
      const put = (value: FileInfo | null) => {
        const all = now.current.answers;
        const answer = all[sectionId];

        write({ ...all, [sectionId]: { ...answer, files: { ...answer.files, [slotId]: value } } });
      };
      const before = now.current.answers[sectionId].files[slotId];

      put(file);

      const result = queue.current.then(async () => {
        try {
          await saveAssignmentDraft(id, { sectionId, file: { slotId, fileId: file?.id ?? null } });
          setError('');
          return true;
        } catch (err) {
          put(before);
          setError(apiError(err, 'The file was not saved. Please try again.'));
          return false;
        }
      });

      queue.current = result;

      return result;
    },
    [id, write],
  );

  const unsaved = Object.keys(dirty).length > 0;

  // Leaving the page with unsaved text: the browser asks first.
  useEffect(() => {
    if (!unsaved || demo) return undefined;

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();

    window.addEventListener('beforeunload', warn);

    return () => window.removeEventListener('beforeunload', warn);
  }, [demo, unsaved]);

  // Going to another page inside the site: save what is left.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (Object.keys(now.current.dirty).length) void save();
    },
    [save],
  );

  return { answers, dirty, saving, unsaved, error, save, setText, setCell, setFile };
}

export type AssignmentDraft = ReturnType<typeof useAssignmentDraft>;
