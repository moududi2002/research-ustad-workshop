// src/components/fc-batch01/slides/layouts/class-03/DataC3.tsx
'use client';

// Thread 2 · population & sampling (animated dots), data collection,
// variables & instruments, and the "which analysis?" chooser.

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowRight, FiCheck, FiDatabase, FiExternalLink, FiUser, FiZap } from 'react-icons/fi';
import type { C3AnalysisSlide, C3CollectionSlide, C3SamplingSlide, C3VariablesSlide } from '@/data/fc-batch01/class-03/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { cn } from '@/lib/utils';

const COLS = 20;
const ROWS = 10;
const STRATA = ['#3A5A78', '#C99589', '#0f766e', '#7c3aed'];

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

function pick(technique: string): number[] {
  const all = Array.from({ length: COLS * ROWS }, (_, i) => i);
  const col = (i: number) => i % COLS;
  const row = (i: number) => Math.floor(i / COLS);
  const stratum = (i: number) => Math.floor(col(i) / 5);
  const cluster = (i: number) => stratum(i) * 2 + Math.floor(row(i) / 5);
  const shuffle = (xs: number[], seed: number) => {
    const r = rng(seed);
    return [...xs].sort(() => r() - 0.5);
  };
  switch (technique) {
    case 'random':
      return shuffle(all, 7).slice(0, 20);
    case 'systematic':
      return all.filter((i) => i % 10 === 3);
    case 'stratified':
      return [0, 1, 2, 3].flatMap((s) => shuffle(all.filter((i) => stratum(i) === s), 11 + s).slice(0, 5));
    case 'cluster':
      return all.filter((i) => cluster(i) === 1 || cluster(i) === 6);
    case 'convenience':
      return [...all].sort((a, b) => col(a) + row(a) * 1.4 - (col(b) + row(b) * 1.4)).slice(0, 20);
    case 'purposive':
      return PURPOSIVE;
    case 'snowball': {
      const out = [87];
      const r = rng(5);
      while (out.length < 20) {
        const last = out[out.length - 1];
        const nb = [last + 1, last - 1, last + COLS, last - COLS, last + COLS + 1].filter(
          (n) => n >= 0 && n < COLS * ROWS && !out.includes(n) && Math.abs(col(n) - col(last)) <= 1,
        );
        out.push(nb.length ? nb[Math.floor(r() * nb.length)] : (last + 7) % (COLS * ROWS));
      }
      return out;
    }
    default:
      return [];
  }
}

const PURPOSIVE = [3, 26, 48, 51, 69, 74, 95, 102, 118, 121, 133, 140, 152, 167, 171, 176, 183, 190, 14, 37];

export function C3Sampling({ slide }: { slide: C3SamplingSlide }) {
  const isPrint = useIsPrint();
  const [tech, setTech] = useState(isPrint ? 'stratified' : 'random');
  const chosen = useMemo(() => pick(tech), [tech]);
  const order = useMemo(() => new Map(chosen.map((id, k) => [id, k])), [chosen]);
  const info = slide.techniques.find((t) => t.id === tech)!;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_360px] gap-5">
        <Reveal>
          <div className="h-[452px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            {(['Probability', 'Non-probability'] as const).map((g) => (
              <div key={g} className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <span className="w-[108px] text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">{g}</span>
                {slide.techniques
                  .filter((t) => t.group === g)
                  .map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      disabled={isPrint}
                      onClick={() => setTech(t.id)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-[12.5px] font-semibold transition-colors',
                        tech === t.id ? (g === 'Probability' ? 'border-accent! bg-accent text-white' : 'border-highlight! bg-highlight text-white') : 'border-border text-foreground-muted hover:border-accent!',
                      )}
                    >
                      {t.name}
                    </button>
                  ))}
              </div>
            ))}
            <div className="relative mt-2">
              <svg viewBox={`0 0 ${COLS * 30} ${ROWS * 26 + 10}`} className="mx-auto h-[236px] w-auto" role="img" aria-label={`${info.name} sampling`}>
                {[1, 2, 3].map((s) => (
                  <line key={s} x1={s * 150} y1={0} x2={s * 150} y2={ROWS * 26 + 6} stroke="rgb(var(--border))" strokeDasharray="3 4" />
                ))}
                <line x1={0} y1={5 * 26 + 2} x2={COLS * 30} y2={5 * 26 + 2} stroke="rgb(var(--border))" strokeDasharray="3 4" />
                {Array.from({ length: COLS * ROWS }, (_, i) => {
                  const c = i % COLS;
                  const r = Math.floor(i / COLS);
                  const k = order.get(i);
                  const on = k !== undefined;
                  const special = tech === 'purposive' && PURPOSIVE.includes(i);
                  return (
                    <motion.circle
                      key={i}
                      cx={c * 30 + 15}
                      cy={r * 26 + 15}
                      fill={STRATA[Math.floor(c / 5)]}
                      stroke={special ? '#111' : 'none'}
                      strokeWidth={2}
                      initial={false}
                      animate={{ r: on ? 10 : 6, opacity: on ? 1 : 0.16 }}
                      transition={{ delay: isPrint ? 0 : on ? (k ?? 0) * 0.035 : 0, type: 'spring', stiffness: 260, damping: 18 }}
                    />
                  );
                })}
                {tech === 'snowball' &&
                  chosen.slice(1).map((id, k) => {
                    const a = chosen[k];
                    return (
                      <motion.line
                        key={`${a}-${id}`}
                        x1={(a % COLS) * 30 + 15}
                        y1={Math.floor(a / COLS) * 26 + 15}
                        x2={(id % COLS) * 30 + 15}
                        y2={Math.floor(id / COLS) * 26 + 15}
                        stroke="#b45309"
                        strokeWidth={2}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: k * 0.035 }}
                      />
                    );
                  })}
              </svg>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-[12px] text-foreground-subtle">
              <span className="flex items-center gap-2">
                {['Faculty A', 'B', 'C', 'D'].map((f, i) => (
                  <span key={f} className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: STRATA[i] }} />
                    {f}
                  </span>
                ))}
                <span>· dashed blocks = classes</span>
              </span>
              <span className="font-mono">
                {chosen.length} of {COLS * ROWS} selected
              </span>
            </div>
            <AnimatePresence mode="wait">
              <motion.p key={tech} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 rounded-xl bg-surface-muted px-3 py-2 text-[14px]">
                <b className={info.group === 'Probability' ? 'text-accent' : 'text-highlight'}>{info.name}:</b> {info.how}
              </motion.p>
            </AnimatePresence>
          </div>
        </Reveal>

        <div className="space-y-2.5">
          <Reveal delay={0.1} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <p className="text-[13.5px]">
                <b className="text-accent">Population — </b>
                {slide.population}
              </p>
              <p className="mt-1.5 text-[13.5px]">
                <b className="text-highlight">Sample — </b>
                {slide.sample}
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.2} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              {slide.example.map((e, i) => (
                <div key={e.label} className="flex items-start gap-2 py-0.5 text-[12.5px]" style={{ paddingLeft: i * 8 }}>
                  {i > 0 && <FiArrowRight className="mt-0.5 h-3 w-3 shrink-0 text-foreground-subtle" />}
                  <span>
                    <b>{e.label}:</b> {e.value}
                  </span>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.3} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">Important considerations</p>
              <ul className="mt-1 space-y-0.5">
                {slide.considerations.map((c) => (
                  <li key={c} className="flex items-start gap-1.5 text-[12.5px]">
                    <FiCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" /> {c}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.4} from="right">
            <p className="rounded-xl bg-highlight/10 px-3.5 py-2 text-[13px] font-semibold text-highlight">{slide.keyMessage}</p>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Data collection                                                     */
/* ------------------------------------------------------------------ */

export function C3Collection({ slide }: { slide: C3CollectionSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="text-[16px] text-foreground-muted">{slide.definition}</p>
      </Reveal>
      <div className="mt-3 grid grid-cols-[1fr_1fr_330px] gap-4">
        {[
          { h: 'Primary data', d: slide.primary, icon: <FiUser className="h-5 w-5" />, c: '#3A5A78' },
          { h: 'Secondary data', d: slide.secondary, icon: <FiDatabase className="h-5 w-5" />, c: '#C99589' },
        ].map((col, ci) => (
          <Reveal key={col.h} delay={0.1 + ci * 0.12} from="scale">
            <div className="h-[330px] overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              <div className="flex items-center gap-3 px-4 py-3 text-white" style={{ background: col.c }}>
                {col.icon}
                <span>
                  <span className="block text-[18px] font-bold">{col.h}</span>
                  <span className="block text-[12.5px] text-white/80">{col.d.text}</span>
                </span>
              </div>
              <ul className="space-y-1.5 p-4">
                {col.d.examples.map((e, i) => (
                  <motion.li key={e} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.06 }} className="flex items-center gap-2 rounded-lg bg-surface-muted px-3 py-1.5 text-[13.5px]">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: col.c }} />
                    {e}
                  </motion.li>
                ))}
              </ul>
            </div>
          </Reveal>
        ))}
        <Reveal delay={0.35} from="right">
          <div className="h-[330px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Before collecting data</p>
            <ol className="mt-2 space-y-2">
              {slide.before.map((b, i) => (
                <li key={b} className="flex items-start gap-2.5 text-[13.5px] leading-snug">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">{i + 1}</span>
                  {b}
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.5}>
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-2.5">
          <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">For CS & AI research:</span>
          {slide.csSources.map((s) =>
            s.url ? (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-[12.5px] font-semibold text-accent hover:underline">
                {s.name} <FiExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span key={s.name} className="rounded-full bg-surface-muted px-3 py-1 text-[12.5px] font-semibold">
                {s.name}
              </span>
            ),
          )}
        </div>
      </Reveal>
      <Sources sources={slide.sources} className="mt-2" />
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Variables & instruments                                             */
/* ------------------------------------------------------------------ */

export function C3Variables({ slide }: { slide: C3VariablesSlide }) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_330px] gap-5">
        <div>
          <Reveal>
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Example · {slide.example.topic}</p>
              <svg viewBox="0 0 640 210" className="mt-2 w-full" role="img" aria-label="Independent, dependent and control variables">
                <defs>
                  <marker id="c3-var-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#3A5A78" />
                  </marker>
                </defs>
                <rect x="10" y="40" width="190" height="70" rx="14" fill="#3A5A78" />
                <text x="105" y="68" textAnchor="middle" fontSize="11" fontWeight="700" fill="white" opacity="0.8">
                  INDEPENDENT
                </text>
                <text x="105" y="90" textAnchor="middle" fontSize="16" fontWeight="700" fill="white">
                  {slide.example.iv}
                </text>
                <motion.path d="M205,75 L425,75" stroke="#3A5A78" strokeWidth="4" markerEnd="url(#c3-var-ar)" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.4, duration: 0.8 }} />
                <text x="315" y="64" textAnchor="middle" fontSize="12" fill="rgb(var(--foreground-muted))">
                  affects?
                </text>
                <rect x="430" y="40" width="200" height="70" rx="14" fill="#C99589" />
                <text x="530" y="68" textAnchor="middle" fontSize="11" fontWeight="700" fill="white" opacity="0.85">
                  DEPENDENT
                </text>
                <text x="530" y="90" textAnchor="middle" fontSize="16" fontWeight="700" fill="white">
                  {slide.example.dv}
                </text>
                {slide.example.controls.map((c, i) => {
                  const x = 70 + i * 180;
                  const on = hover === c;
                  return (
                    <g key={c} onMouseEnter={() => setHover(c)} onMouseLeave={() => setHover(null)} style={{ cursor: 'pointer' }}>
                      <motion.path d={`M${x + 80},150 L${x + 80 + (i - 1) * 20},${on ? 112 : 120}`} stroke="#333456" strokeWidth="2" strokeDasharray="4 3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 + i * 0.15 }} />
                      <motion.rect x={x} y={150} width={160} height={46} rx={10} fill={on ? '#333456' : 'rgb(var(--surface-muted))'} stroke="#333456" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 + i * 0.15 }} />
                      <text x={x + 80} y={177} textAnchor="middle" fontSize="12.5" fontWeight="600" fill={on ? 'white' : 'rgb(var(--foreground))'}>
                        {c}
                      </text>
                    </g>
                  );
                })}
                <text x="20" y="205" fontSize="11" fill="rgb(var(--foreground-subtle))">
                  Control variables — hover: other explanations to rule out
                </text>
              </svg>
            </div>
          </Reveal>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {slide.definitions.map((d, i) => (
              <Reveal key={d.name} delay={0.3 + i * 0.08}>
                <div className="h-[70px] rounded-xl border border-border bg-surface px-3.5 py-2">
                  <p className="text-[14px] font-bold" style={{ color: ['#3A5A78', '#C99589', '#333456'][i] }}>
                    {d.name} variable
                  </p>
                  <p className="text-[12.5px] leading-snug text-foreground-muted">{d.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <Reveal delay={0.2} from="right">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[13px] text-foreground-muted">{slide.instrument}</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {slide.instruments.map((x) => (
                  <li key={x} className="rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-semibold text-accent">
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.35} from="right">
            <div className="rounded-2xl border border-highlight/40! bg-highlight/[0.06] p-4">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-highlight">Questionnaire design tips</p>
              <ul className="mt-2 space-y-1.5">
                {slide.tips.map((t) => (
                  <li key={t} className="flex items-start gap-2 text-[13.5px]">
                    <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-highlight" /> {t}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[12px] font-semibold text-foreground-subtle">→ Put these to the test in Activity 02</p>
            </div>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Which analysis? chooser                                             */
/* ------------------------------------------------------------------ */

export function C3Analysis({ slide }: { slide: C3AnalysisSlide }) {
  const isPrint = useIsPrint();
  const [data, setData] = useState('num');
  const [goal, setGoal] = useState('relate');
  const rule = slide.rules.find((r) => r.data === data && r.goal === goal);

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_360px] gap-5">
        <Reveal>
          <div className="h-[436px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Which analysis? {!isPrint && <span className="font-medium normal-case tracking-normal text-foreground-subtle">— pick your data, then your goal</span>}</p>
            <p className="mt-3 text-[12px] font-bold text-foreground-subtle">1 · My data are…</p>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {slide.dataTypes.map((d) => (
                <button key={d.id} type="button" disabled={isPrint} onClick={() => setData(d.id)} className={cn('rounded-xl border px-2.5 py-2 text-[13px] font-semibold', data === d.id ? 'border-[#3A5A78]! bg-[#3A5A78] text-white' : 'border-border hover:border-[#3A5A78]!')}>
                  {d.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[12px] font-bold text-foreground-subtle">2 · I want to…</p>
            <div className="mt-1.5 grid grid-cols-5 gap-2">
              {slide.goals.map((g) => (
                <button key={g.id} type="button" disabled={isPrint} onClick={() => setGoal(g.id)} className={cn('rounded-xl border px-2 py-2 text-[13px] font-semibold', goal === g.id ? 'border-[#C99589]! bg-[#C99589] text-white' : 'border-border hover:border-[#C99589]!')}>
                  {g.label}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              {rule && (
                <motion.div key={`${data}-${goal}`} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} className="mt-4 flex items-center gap-5 rounded-2xl bg-gradient-to-r from-[#333456] to-[#3A5A78] px-6 py-5 text-white">
                  <FiZap className="h-9 w-9 shrink-0 text-[#C99589]" />
                  <div>
                    <p className="text-[11.5px] font-bold uppercase tracking-[0.18em] text-white/70">A good starting point</p>
                    <p className="font-serif text-[30px] font-semibold leading-tight">{rule.method}</p>
                    <p className="text-[14px] text-white/85">{rule.why}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <p className="mt-3 text-[12px] italic text-foreground-subtle">Starting points, not rules — always check each test’s assumptions.</p>
          </div>
        </Reveal>
        <div className="space-y-2">
          {[
            { h: 'Descriptive statistics', items: slide.descriptive, c: '#3A5A78' },
            { h: 'Qualitative analysis', items: slide.qualitative, c: '#C99589', flow: true },
            { h: 'AI / ML pipeline', items: slide.ml, c: '#333456', flow: true },
            { h: 'Evaluation metrics', items: slide.metrics, c: '#0f766e' },
            { h: 'Useful tools', items: slide.tools, c: '#78716c' },
          ].map((b, i) => (
            <Reveal key={b.h} delay={0.15 + i * 0.07} from="right">
              <div className="rounded-xl border border-border bg-surface px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: b.c }}>
                  {b.h}
                </p>
                <p className="mt-0.5 text-[12.5px] leading-snug">{b.items.join(b.flow ? ' → ' : ' · ')}</p>
              </div>
            </Reveal>
          ))}
          <Sources sources={slide.sources} />
        </div>
      </div>
      <Reveal delay={0.6}>
        <p className="mt-2.5 text-center text-[14.5px] font-semibold text-highlight">Remember: {slide.remember}</p>
      </Reveal>
    </SlideFrame>
  );
}
