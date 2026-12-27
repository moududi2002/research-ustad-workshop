// frontend/src/components/class/assess/TeacherPicker.tsx
//
// The teachers of an assignment as one dropdown with several choices. Without
// onChange (a teacher looks at it) only the names are shown.

'use client';

import { useEffect, useRef, useState } from 'react';
import { FiChevronDown, FiPlus } from 'react-icons/fi';

import { inputClass } from '../shared/ModalFrame';

export default function TeacherPicker({
  teachers,
  selected,
  onChange,
}: {
  teachers: { id: string; name: string }[];
  selected: string[];
  onChange?: (ids: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const names = teachers.filter((t) => selected.includes(t.id)).map((t) => t.name).join(', ');

  // A click outside or Escape closes the list.
  useEffect(() => {
    if (!open) return undefined;

    const click = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', click);
    document.addEventListener('keydown', key);

    return () => {
      document.removeEventListener('pointerdown', click);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  return (
    <div ref={box} className="relative" data-testid="teachers">
      <p className="mb-2 text-sm font-semibold text-slate-700">Teachers (only they and Admins see it)</p>

      {onChange ? (
        <button type="button" aria-expanded={open} aria-label={`Teachers: ${names || 'Admins only'}`} onClick={() => setOpen(!open)} className={`${inputClass} flex items-center justify-between gap-3 text-left`}>
          <span data-testid="teacher-names">{names || 'Admins only'}</span>
          <FiChevronDown aria-hidden="true" className={`shrink-0 transition ${open ? 'rotate-180' : ''}`} />
        </button>
      ) : (
        <p data-testid="teacher-names" className={`${inputClass} bg-[#F5F8FB]`}>{names}</p>
      )}

      {onChange && open && (
        <div className="absolute inset-x-0 z-30 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-card">
          <ul className="max-h-64 overflow-y-auto p-1.5">
            {teachers.map((t) => (
              <li key={t.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-800 hover:bg-[#F5F8FB]">
                  <input
                    type="checkbox"
                    checked={selected.includes(t.id)}
                    onChange={(e) => onChange(e.target.checked ? [...selected, t.id] : selected.filter((id) => id !== t.id))}
                    className="h-4 w-4 accent-[#3A5A78]"
                  />
                  {t.name}
                </label>
              </li>
            ))}
            {teachers.length === 0 && <li className="px-3 py-2.5 text-sm text-slate-500">No teachers in this batch yet.</li>}
          </ul>
          <div className="border-t border-slate-100 p-2 text-right">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-[#3A5A78] px-4 py-2 text-xs font-bold text-white hover:bg-[#263D55]">Done</button>
          </div>
        </div>
      )}

      {onChange && !open && (
        <button type="button" onClick={() => setOpen(true)} className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#3A5A78] hover:underline">
          <FiPlus aria-hidden="true" /> Add more teachers
        </button>
      )}
    </div>
  );
}
