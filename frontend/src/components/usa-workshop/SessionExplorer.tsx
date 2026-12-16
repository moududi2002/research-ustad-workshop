// frontend/src/components/usa-workshop/SessionExplorer.tsx
//
// The two workshop parts as tabs; each part's topics open and close.

'use client';

import { useState } from 'react';
import { FiCheck, FiChevronDown, FiClock } from 'react-icons/fi';

import type { WorkshopPart } from '@/data/usaUndergradWorkshop';

export default function SessionExplorer({ parts }: { parts: WorkshopPart[] }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(0);
  const part = parts[active];
  const total = part.groups.reduce((n, g) => n + g.points.length, 0);

  return (
    <div>
      <div role="tablist" aria-label="Workshop parts" className="grid gap-3 sm:grid-cols-2">
        {parts.map((p, i) => {
          const on = i === active;
          return (
            <button
              key={p.number}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => {
                setActive(i);
                setOpen(0);
              }}
              className={`rounded-2xl border p-5 text-left transition-all ${
                on
                  ? 'border-[#263D55] bg-[#263D55] text-white shadow-card'
                  : 'border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-[#3A5A78]'
              }`}
            >
              <span className={`text-xs font-bold uppercase tracking-[0.2em] ${on ? 'text-[#F0C9BE]' : 'text-[#B07468]'}`}>
                Part {p.number} · {p.label}
              </span>
              <span className="mt-2 block font-display text-lg font-bold leading-snug">{p.title}</span>
              <span className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold ${on ? 'text-slate-200' : 'text-slate-500'}`}>
                <FiClock aria-hidden="true" /> {p.duration}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-5">
          <p className="max-w-2xl text-[15px] leading-7 text-slate-600">{part.goal}</p>
          <span className="rounded-full bg-[#F5F8FB] px-3 py-1.5 text-xs font-bold text-[#3A5A78]">
            {part.groups.length} modules · {total} topics
          </span>
        </div>

        <ol className="mt-2 divide-y divide-slate-100">
          {part.groups.map((g, i) => {
            const expanded = open === i;
            return (
              <li key={g.title}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : i)}
                  className="flex w-full items-center gap-4 py-4 text-left"
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold transition-colors ${
                      expanded ? 'bg-[#C99589] text-white' : 'bg-[#F5F8FB] text-[#263D55]'
                    }`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="flex-1 font-semibold text-[#263D55]">{g.title}</span>
                  <span className="hidden text-xs text-slate-400 sm:inline">{g.points.length} topics</span>
                  <FiChevronDown
                    aria-hidden="true"
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
                  />
                </button>
                <div className={`grid transition-[grid-template-rows] duration-300 ${expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <div className="overflow-hidden">
                    <ul className="grid gap-2 pb-5 pl-13 sm:grid-cols-2">
                      {g.points.map((point) => (
                        <li key={point} className="flex gap-2.5 text-sm leading-6 text-slate-700">
                          <FiCheck aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[#C99589]" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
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
