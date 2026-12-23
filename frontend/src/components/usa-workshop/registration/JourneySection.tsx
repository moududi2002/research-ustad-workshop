// frontend/src/components/usa-workshop/registration/JourneySection.tsx
//
// One stop of the registration. Only one is open at a time; a finished stop
// folds into a summary that can be opened again. The line beside the stops
// fills as questions are answered, and the plane moves to the open stop.

'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FiEdit2 } from 'react-icons/fi';

import { PLANE_PATH } from '../flight';
import { DrawnTick } from './fields';

export const sectionId = (index: number) => `usa-section-${index}`;
export const FOLD_MS = 380;

export default function JourneySection({
  index,
  title,
  description,
  summary,
  open,
  done,
  reachable,
  progress,
  last = false,
  onOpen,
  children,
}: {
  index: number;
  title: string;
  description: string;
  summary: string;
  open: boolean;
  /** Every required answer of this stop is valid. */
  done: boolean;
  /** Every stop before this one is done. */
  reachable: boolean;
  /** Answered share of the required questions, 0 to 1. */
  progress: number;
  last?: boolean;
  onOpen: () => void;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const finished = done && !open;

  return (
    <li id={sectionId(index)} className="relative scroll-mt-24 pl-10 sm:scroll-mt-28 sm:pl-14">
      {/* Line to the next stop */}
      {!last && (
        <span aria-hidden="true" className="absolute -bottom-9 left-[15px] top-9 w-0.5 rounded-full bg-[#CBD8E4] sm:left-[19px]">
          <motion.span
            className="block h-full w-full origin-top rounded-full bg-[#B07468]"
            initial={false}
            animate={{ scaleY: progress }}
            transition={{ duration: reduced ? 0 : 0.5, ease: [0.45, 0, 0.2, 1] }}
          />
        </span>
      )}

      {/* Marker */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-5 grid h-8 w-8 place-items-center rounded-full border-2 text-sm font-bold transition-colors duration-300 sm:h-10 sm:w-10 ${
          finished ? 'border-[#B07468] bg-[#B07468] text-white' : 'border-[#CBD8E4] bg-white text-slate-500'
        }`}
      >
        {finished ? <DrawnTick /> : index + 1}
        {open && (
          <motion.span
            layoutId="usa-journey-plane"
            transition={{ duration: 0.6, ease: [0.45, 0, 0.2, 1] }}
            className="absolute -inset-0.5 z-10 grid place-items-center rounded-full bg-[#263D55]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 rotate-180 fill-white sm:h-5 sm:w-5">
              <path d={PLANE_PATH} />
            </svg>
          </motion.span>
        )}
      </span>

      <section
        aria-labelledby={`${sectionId(index)}-title`}
        className={`rounded-2xl border bg-white transition-[border-color,box-shadow] duration-300 ${
          open ? 'border-[#3A5A78]/40 shadow-card' : 'border-slate-200'
        }`}
      >
        <h2 id={`${sectionId(index)}-title`}>
          <button
            type="button"
            onClick={onOpen}
            disabled={!open && !reachable}
            aria-expanded={open}
            aria-controls={`${sectionId(index)}-panel`}
            className="group flex w-full items-center gap-4 rounded-2xl px-5 py-5 text-left outline-hidden focus-visible:ring-4 focus-visible:ring-[#3A5A78]/30 disabled:cursor-default sm:px-7"
          >
            <span className="min-w-0 flex-1">
              <span className={`block font-display text-lg font-bold sm:text-xl ${open || reachable ? 'text-[#263D55]' : 'text-slate-500'}`}>
                {title}
              </span>
              <span className={`mt-1 block text-sm leading-6 ${finished ? 'break-words font-medium text-slate-700' : 'text-slate-500'}`}>
                {finished ? summary : description}
              </span>
            </span>
            {finished && (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#3A5A78] group-hover:underline">
                <FiEdit2 aria-hidden="true" className="h-3.5 w-3.5" />
                Edit
              </span>
            )}
          </button>
        </h2>

        <motion.div
          id={`${sectionId(index)}-panel`}
          initial={false}
          animate={open ? 'open' : 'closed'}
          variants={{
            // Hidden panels leave the tab order; an open one may show its focus rings.
            open: { height: 'auto', opacity: 1, visibility: 'visible', transitionEnd: { overflow: 'visible' } },
            closed: { height: 0, opacity: 0, overflow: 'hidden', transitionEnd: { visibility: 'hidden' } },
          }}
          transition={{ duration: reduced ? 0 : FOLD_MS / 1000, ease: [0.45, 0, 0.2, 1] }}
        >
          <div className="border-t border-slate-100 px-5 pb-6 pt-6 sm:px-7 sm:pb-7">{children}</div>
        </motion.div>
      </section>
    </li>
  );
}
