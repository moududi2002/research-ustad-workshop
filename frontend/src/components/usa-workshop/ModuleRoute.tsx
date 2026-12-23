// frontend/src/components/usa-workshop/ModuleRoute.tsx
//
// The six modules as stops on a flight. On large screens a route map stays
// beside the list and the plane flies to the module being read; on phones the
// plane moves down a line next to the modules.

'use client';

import { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion, useScroll, useTransform } from 'framer-motion';
import type { IconType } from 'react-icons';
import { FiCheck, FiDollarSign, FiFileText, FiGlobe, FiMap, FiSearch, FiSend } from 'react-icons/fi';

import type { WorkshopModule } from '@/data/usaUndergradWorkshop';

import { PLANE_PATH, flownPath, planeTransform, pointAt, type Curve } from './flight';
import { useFlight } from './useFlight';

const ICONS: IconType[] = [FiGlobe, FiSearch, FiDollarSign, FiFileText, FiSend, FiMap];

const ROUTE: Curve = [
  [60, 372],
  [330, 300],
  [-70, 130],
  [230, 36],
];
const SCALE = 1.5;

const list = { hidden: {}, shown: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } } };
const topic = {
  hidden: { opacity: 0, x: -14 },
  shown: { opacity: 1, x: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};
const tick = {
  hidden: { scale: 0 },
  shown: { scale: 1, transition: { type: 'spring' as const, stiffness: 420, damping: 18 } },
};

function RouteMap({ modules, active }: { modules: WorkshopModule[]; active: number }) {
  const last = modules.length - 1;
  const { plane, trail } = useFlight(ROUTE, active / last, { duration: 0.9, scale: SCALE });

  return (
    <nav aria-label="Modules" className="rounded-3xl bg-[#263D55] p-5">
      <svg viewBox="0 0 340 410" className="mx-auto max-h-[calc(100vh-10rem)] w-full">
        <path d={flownPath(ROUTE, 1)} fill="none" stroke="#7F9AB3" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
        <path ref={trail} d={flownPath(ROUTE, 0)} fill="none" stroke="#F0C9BE" strokeWidth="3" strokeLinecap="round" />
        {modules.map((m, i) => {
          const [x, y] = pointAt(ROUTE, i / last);
          const on = i === active;
          return (
            <a key={m.number} href={`#module-${m.number}`} aria-label={`Module ${m.number}: ${m.title}`} aria-current={on ? 'step' : undefined} className="group">
              <rect x={x - 16} y={y - 20} width="150" height="46" fill="transparent" />
              <circle cx={x} cy={y} r="7" fill={i <= active ? '#F0C9BE' : '#263D55'} stroke={i <= active ? '#F0C9BE' : '#7F9AB3'} strokeWidth="2" className="transition-colors duration-500" />
              <text
                x={x + 28}
                // The route leaves the first stop towards its label, so that label sits lower.
                y={i === 0 ? y + 22 : y + 5}
                fontSize="15"
                fontWeight={on ? 700 : 500}
                fill={on ? '#FFFFFF' : '#C3D0DC'}
                className="transition-colors duration-300 group-hover:fill-white group-focus-visible:underline"
              >
                {m.stop}
              </text>
            </a>
          );
        })}
        <g ref={plane} transform={planeTransform(ROUTE, 0, SCALE)} className="pointer-events-none">
          <path d={PLANE_PATH} fill="#FFFFFF" stroke="#263D55" strokeWidth="1.2" />
        </g>
      </svg>
    </nav>
  );
}

function ModuleStop({ module, index, active, last }: { module: WorkshopModule; index: number; active: boolean; last: boolean }) {
  const Icon = ICONS[index % ICONS.length];

  return (
    <li
      id={`module-${module.number}`}
      data-index={index}
      className={`scroll-mt-28 rounded-3xl border p-5 transition-[border-color,box-shadow] duration-500 sm:p-7 ${
        last ? 'border-[#263D55] bg-[#263D55] text-white' : `bg-white ${active ? 'border-[#3A5A78] shadow-card' : 'border-slate-200'}`
      }`}
    >
      <div className="flex items-start gap-4">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition-colors duration-500 ${
            last ? 'bg-[#F0C9BE] text-[#263D55]' : active ? 'bg-[#263D55] text-[#F0C9BE]' : 'bg-[#EAF0F6] text-[#3A5A78]'
          }`}
        >
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
        <div>
          <p className={`text-sm font-semibold ${last ? 'text-[#F0C9BE]' : 'text-[#9A5F53]'}`}>Module {module.number}</p>
          <h3 className={`mt-0.5 font-display text-xl font-bold leading-snug sm:text-2xl ${last ? 'text-white' : 'text-[#263D55]'}`}>{module.title}</h3>
        </div>
      </div>

      <motion.ul variants={list} initial="hidden" whileInView="shown" viewport={{ once: true, amount: 0.25 }} className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2 sm:pl-16">
        {module.topics.map((t) => (
          <motion.li key={t} variants={topic} className={`flex gap-3 text-[15px] leading-6 ${last ? 'text-slate-100' : 'text-slate-700'}`}>
            <motion.span
              variants={tick}
              aria-hidden="true"
              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${last ? 'bg-white/15 text-[#F0C9BE]' : 'bg-[#F8E9E4] text-[#9A5F53]'}`}
            >
              <FiCheck className="h-3 w-3" strokeWidth={3} />
            </motion.span>
            {t}
          </motion.li>
        ))}
      </motion.ul>
    </li>
  );
}

export default function ModuleRoute({ modules }: { modules: WorkshopModule[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 55%', 'end 55%'] });
  const planeTop = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  // The module crossing the middle of the screen is the active one.
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        });
      },
      { rootMargin: '-45% 0px -54% 0px' },
    );
    Array.from(ref.current.children).forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="hidden lg:sticky lg:top-28 lg:col-span-4 lg:block">
          <RouteMap modules={modules} active={active} />
        </div>

        <div className="relative pl-9 lg:col-span-8 lg:pl-0">
          <div aria-hidden="true" className="absolute inset-y-3 left-2.5 w-0.5 rounded-full bg-[#CBD8E4] lg:hidden">
            <motion.div style={{ scaleY: scrollYProgress }} className="h-full w-full origin-top rounded-full bg-[#B07468]" />
            <motion.div style={{ top: planeTop }} className="absolute left-1/2 -ml-3.5 -mt-3.5 grid h-7 w-7 place-items-center rounded-full bg-[#263D55]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 rotate-180 fill-white">
                <path d={PLANE_PATH} />
              </svg>
            </motion.div>
          </div>

          <ol ref={ref} className="grid gap-5">
            {modules.map((m, i) => (
              <ModuleStop key={m.number} module={m} index={i} active={i === active} last={i === modules.length - 1} />
            ))}
          </ol>
        </div>
      </div>
    </MotionConfig>
  );
}
