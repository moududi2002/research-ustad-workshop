// frontend/src/components/usa-workshop/FaqList.tsx
//
// Questions that open and close, for /undergraduate-study-usa.

'use client';

import { useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';

export default function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {items.map((item, i) => {
        const expanded = open === i;
        return (
          <li key={item.q}>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? null : i)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-[#263D55] sm:px-6"
            >
              {item.q}
              <FiChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <p className="overflow-hidden px-5 text-sm leading-7 text-slate-600 sm:px-6">
                <span className="block pb-5">{item.a}</span>
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
