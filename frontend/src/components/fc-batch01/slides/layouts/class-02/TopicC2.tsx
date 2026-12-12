// src/components/fc-batch01/slides/layouts/class-02/TopicC2.tsx
'use client';

// Session 02 · feasibility check, novelty & gap types, the gap-finding
// flowchart, and research questions / objectives / hypotheses.

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiAlertTriangle, FiArrowRight, FiCheck, FiPlay, FiRotateCcw, FiZap } from 'react-icons/fi';
import type {
  C2GapFlowSlide,
  C2GapsSlide,
  C2ResearchQuestionsSlide,
  C2TopicCheckSlide,
} from '@/data/fc-batch01/class-02/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Icon from '../../primitives/Icon';
import Sources from '../../primitives/Sources';
import { useIsPrint } from '../../primitives/DeckMode';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Feasibility check + FINER                                           */
/* ------------------------------------------------------------------ */

export function C2TopicCheck({ slide }: { slide: C2TopicCheckSlide }) {
  const isPrint = useIsPrint();
  const [ticked, setTicked] = useState<boolean[]>(() => slide.factors.map(() => false));
  const count = ticked.filter(Boolean).length;
  const total = slide.factors.length;
  const verdict =
    count === 0
      ? 'Tick the factors your topic meets'
      : count === total
        ? 'Strong, feasible topic — test it with FINER'
        : count >= 5
          ? 'Promising — fix the missing factors'
          : 'Narrow or change the topic';

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="text-[16.5px] text-foreground-muted">{slide.intro}</p>
      </Reveal>
      <div className="mt-4 grid grid-cols-[1fr_300px] gap-5">
        <div>
          <div className="grid grid-cols-4 gap-2.5">
            {slide.factors.map((f, i) => {
              const on = ticked[i];
              return (
                <Reveal key={f.name} delay={0.08 + i * 0.05} from="scale">
                  <button
                    type="button"
                    disabled={isPrint}
                    onClick={() => setTicked((t) => t.map((v, j) => (j === i ? !v : v)))}
                    aria-pressed={on}
                    className={cn(
                      'relative flex h-[128px] w-full flex-col rounded-2xl border p-3.5 text-left transition-all',
                      on ? 'border-accent! bg-accent-soft shadow-sm' : 'border-border bg-surface hover:border-accent/50!',
                    )}
                  >
                    <span className="flex items-center justify-between">
                      <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl', on ? 'bg-accent text-white' : 'bg-surface-muted text-accent')}>
                        <Icon name={f.icon} className="h-[18px] w-[18px]" />
                      </span>
                      <span className={cn('flex h-6 w-6 items-center justify-center rounded-full border-2', on ? 'border-accent! bg-accent text-white' : 'border-border')}>
                        {on && <FiCheck className="h-3.5 w-3.5" />}
                      </span>
                    </span>
                    <span className="mt-2 text-[14.5px] font-bold leading-tight">
                      {i + 1}. {f.name}
                    </span>
                    <span className="mt-0.5 text-[12.5px] leading-snug text-foreground-muted">{f.question}</span>
                  </button>
                </Reveal>
              );
            })}
            {/* meter */}
            <Reveal delay={0.5} from="scale">
              <div className="flex h-[128px] flex-col justify-center rounded-2xl border border-highlight/40! bg-highlight/[0.06] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-highlight">Feasibility meter</p>
                <p className="mt-1 font-serif text-[30px] font-semibold leading-none">
                  {count}
                  <span className="text-[16px] text-foreground-subtle"> / {total}</span>
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted">
                  <motion.div className="h-full rounded-full bg-highlight" initial={false} animate={{ width: `${(count / total) * 100}%` }} />
                </div>
                <p className="mt-1.5 text-[11.5px] font-semibold leading-tight text-foreground-muted">{verdict}</p>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.7}>
            <p className="mt-4 rounded-xl border border-accent/25! bg-accent-soft/50 px-4 py-2.5 text-[15px] font-semibold text-foreground">
              <span className="text-accent">Key takeaway — </span>
              {slide.takeaway}
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.3} from="right">
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">The FINER framework</p>
            <ul className="mt-2.5 space-y-2">
              {slide.finer.map((f, i) => (
                <motion.li
                  key={f.letter}
                  initial={isPrint ? false : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.45 + i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent font-serif text-[24px] font-semibold text-white">
                    {f.letter}
                  </span>
                  <span>
                    <span className="block text-[15px] font-bold leading-tight">{f.word}</span>
                    <span className="block text-[12.5px] text-foreground-muted">{f.asks}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
            <Sources sources={[slide.source]} className="mt-3" />
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Novelty vs gap + five gap types (flip cards)                        */
/* ------------------------------------------------------------------ */

export function C2Gaps({ slide }: { slide: C2GapsSlide }) {
  const isPrint = useIsPrint();
  const [flipped, setFlipped] = useState<number | null>(null);

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-2 gap-4">
        {[
          { h: 'Research novelty', t: slide.novelty, icon: 'spark' as const },
          { h: 'Research gap', t: slide.gap, icon: 'target' as const },
        ].map((d, i) => (
          <Reveal key={d.h} delay={0.05 + i * 0.1} from={i ? 'right' : 'left'}>
            <div className="flex h-[104px] items-center gap-4 rounded-2xl border border-border bg-surface px-5 shadow-sm">
              <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white', i ? 'bg-highlight' : 'bg-accent')}>
                <Icon name={d.icon} className="h-6 w-6" />
              </span>
              <p className="text-[15px] leading-snug text-foreground-muted">
                <span className="block font-sans text-[17px] font-bold text-foreground">{d.h}</span>
                {d.t}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.25}>
        <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.18em] text-foreground-subtle">
          Common types of research gaps {!isPrint && <span className="font-medium normal-case tracking-normal">· click a card for an example</span>}
        </p>
      </Reveal>
      <div className="mt-2 grid grid-cols-5 gap-3">
        {slide.types.map((g, i) => {
          const back = flipped === i;
          return (
            <Reveal key={g.name} delay={0.3 + i * 0.07} from="scale">
              <button
                type="button"
                disabled={isPrint}
                onClick={() => setFlipped(back ? null : i)}
                className="h-[236px] w-full [perspective:900px]"
              >
                <motion.div
                  initial={false}
                  animate={{ rotateY: back ? 180 : 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="relative h-full w-full [transform-style:preserve-3d]"
                >
                  <div className="absolute inset-0 flex flex-col rounded-2xl border border-border bg-surface p-4 text-left shadow-sm [backface-visibility:hidden]">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <Icon name={g.icon} className="h-5 w-5" />
                    </span>
                    <h3 className="mt-3 font-sans text-[16px] font-bold leading-tight">{g.name}</h3>
                    <p className="mt-1.5 text-[13.5px] leading-snug text-foreground-muted">{g.detail}</p>
                    {isPrint ? (
                      <p className="mt-auto rounded-lg bg-surface-muted px-2.5 py-1.5 text-[12px] italic text-foreground-muted">e.g. {g.example}</p>
                    ) : (
                      <p className="mt-auto text-[11.5px] font-semibold text-accent">Show example ↻</p>
                    )}
                  </div>
                  <div className="absolute inset-0 flex flex-col justify-center rounded-2xl bg-accent p-4 text-left text-white shadow-md [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">{g.name} · example</p>
                    <p className="mt-2 font-serif text-[18px] leading-snug">“{g.example}”</p>
                  </div>
                </motion.div>
              </button>
            </Reveal>
          );
        })}
      </div>
      <Reveal delay={0.7}>
        <div className="mt-3 flex items-end justify-between gap-6">
          <p className="max-w-[760px] text-[11.5px] italic leading-snug text-foreground-subtle">{slide.note}</p>
          <Sources sources={slide.sources} className="shrink-0" />
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* How to identify a gap — animated flowchart                          */
/* ------------------------------------------------------------------ */

export function C2GapFlow({ slide }: { slide: C2GapFlowSlide }) {
  const isPrint = useIsPrint();
  const last = slide.steps.length + 2; // steps, decision, outcomes
  const [stage, setStage] = useState(isPrint ? last : 0);
  const [playing, setPlaying] = useState(!isPrint);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (stage >= last) setPlaying(false);
      else setStage(stage + 1);
    }, stage === 0 ? 500 : 850);
    return () => clearTimeout(t);
  }, [playing, stage, last]);

  const shown = isPrint ? last : stage;

  return (
    <SlideFrame
      eyebrow={slide.eyebrow}
      title={slide.title}
      aside={
        !isPrint && (
          <button
            type="button"
            onClick={() => {
              setStage(0);
              setPlaying(true);
            }}
            className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-accent/40! px-4 py-1.5 text-[13px] font-semibold text-accent hover:bg-accent hover:text-white"
          >
            {stage >= last ? <FiRotateCcw className="h-3.5 w-3.5" /> : <FiPlay className="h-3.5 w-3.5" />}
            {stage >= last ? 'Replay' : 'Play'}
          </button>
        )
      }
    >
      {/* four steps */}
      <div className="flex items-stretch">
        {slide.steps.map((s, i) => (
          <div key={s.title} className="flex flex-1 items-center">
            <motion.div
              initial={false}
              animate={{ opacity: shown > i ? 1 : 0.15, y: shown > i ? 0 : 10 }}
              transition={{ type: 'spring', stiffness: 220, damping: 22 }}
              className="h-[150px] flex-1 rounded-2xl border border-border bg-surface p-4 shadow-sm"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white">
                  <Icon name={s.icon} className="h-[18px] w-[18px]" />
                </span>
                <span className="font-mono text-[13px] font-bold text-accent">Step {i + 1}</span>
              </div>
              <h3 className="mt-2.5 font-sans text-[16px] font-bold leading-tight">{s.title}</h3>
              <p className="mt-1 text-[13px] leading-snug text-foreground-muted">{s.detail}</p>
            </motion.div>
            {i < slide.steps.length - 1 && (
              <motion.span initial={false} animate={{ opacity: shown > i + 1 ? 1 : 0.15 }} className="px-1.5 text-accent">
                <FiArrowRight className="h-5 w-5" />
              </motion.span>
            )}
          </div>
        ))}
      </div>

      {/* decision */}
      <div className="mt-4 grid grid-cols-[360px_1fr] items-center gap-5">
        <motion.div
          initial={false}
          animate={{ opacity: shown > slide.steps.length ? 1 : 0.15, scale: shown > slide.steps.length ? 1 : 0.94 }}
          className="relative flex h-[170px] items-center justify-center"
        >
          <svg viewBox="0 0 360 170" className="absolute inset-0 h-full w-full" aria-hidden>
            <polygon points="180,6 354,85 180,164 6,85" fill="rgb(var(--highlight) / 0.1)" stroke="rgb(var(--highlight))" strokeWidth="2.5" />
          </svg>
          <p className="relative max-w-[220px] text-center text-[15.5px] font-bold leading-snug">
            <span className="block font-mono text-[11.5px] font-bold uppercase tracking-[0.16em] text-highlight">Step 5 · verify</span>
            {slide.decision.question}
          </p>
        </motion.div>
        <div className="space-y-3">
          {[
            { k: 'Yes', t: slide.decision.yes, good: false },
            { k: 'No', t: slide.decision.no, good: true },
          ].map((o, i) => (
            <motion.div
              key={o.k}
              initial={false}
              animate={{ opacity: shown > slide.steps.length + 1 ? 1 : 0.15, x: shown > slide.steps.length + 1 ? 0 : -14 }}
              transition={{ delay: isPrint ? 0 : i * 0.15 }}
              className={cn(
                'flex items-center gap-3 rounded-2xl border px-4 py-3',
                o.good ? 'border-accent! bg-accent-soft' : 'border-border bg-surface-muted/60',
              )}
            >
              <span className={cn('rounded-full px-2.5 py-0.5 text-[12px] font-bold text-white', o.good ? 'bg-accent' : 'bg-foreground-subtle')}>{o.k}</span>
              <span className={cn('text-[15px] font-semibold', o.good ? 'text-accent' : 'text-foreground-muted')}>{o.t}</span>
            </motion.div>
          ))}
          <motion.p
            initial={false}
            animate={{ opacity: shown >= last ? 1 : 0 }}
            className="flex items-start gap-2 text-[13px] leading-snug text-foreground-muted"
          >
            <FiZap className="mt-0.5 h-4 w-4 shrink-0 text-highlight" /> {slide.tip}
          </motion.p>
        </div>
      </div>

      <Reveal delay={0.3}>
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-danger/30! bg-danger/[0.05] px-4 py-2.5 text-[14.5px] font-semibold leading-snug text-foreground">
          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" /> {slide.warning}
        </p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Research questions, objectives & hypotheses                         */
/* ------------------------------------------------------------------ */

export function C2ResearchQuestions({ slide }: { slide: C2ResearchQuestionsSlide }) {
  const isPrint = useIsPrint();
  const [hl, setHl] = useState<string | null>(null);

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-3 gap-3">
        {slide.definitions.map((d, i) => (
          <Reveal key={d.term} delay={0.05 + i * 0.08}>
            <div className="flex h-[70px] items-center gap-3 rounded-2xl border border-border bg-surface px-4 shadow-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Icon name={d.icon} className="h-5 w-5" />
              </span>
              <p className="text-[13.5px] leading-snug text-foreground-muted">
                <span className="block text-[15px] font-bold text-foreground">{d.term}</span>
                {d.text}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-3.5 grid grid-cols-[1fr_400px] gap-4">
        <Reveal delay={0.25}>
          <div className="h-[340px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <Row label="Topic" tone="muted">
              <span className="font-semibold">“{slide.topic}”</span>
            </Row>
            <Row label="Question">{slide.question}</Row>
            <Row label="Objectives">
              <ol className="space-y-0.5">
                {slide.objectives.map((o, i) => (
                  <li key={o} className="flex gap-1.5">
                    <span className="font-mono text-[12px] font-bold text-accent">{i + 1}.</span> {o}
                  </li>
                ))}
              </ol>
            </Row>
            <Row label="Hypotheses" last>
              <div className="space-y-1.5">
                {slide.hypotheses.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    disabled={isPrint}
                    onMouseEnter={() => setHl(h.id)}
                    onMouseLeave={() => setHl(null)}
                    onClick={() => setHl(hl === h.id ? null : h.id)}
                    className={cn(
                      'flex w-full gap-2 rounded-lg px-2 py-1 text-left transition-colors',
                      hl === h.id ? 'bg-highlight/15' : 'hover:bg-surface-muted',
                    )}
                  >
                    <span className="font-mono text-[13px] font-bold text-highlight">{h.id}</span>
                    <span>{h.text}</span>
                  </button>
                ))}
              </div>
            </Row>
          </div>
        </Reveal>

        <Reveal delay={0.35} from="right">
          <div className="h-[340px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Hypotheses as a model</p>
            <TamDiagram model={slide.model} hl={hl} animate={!isPrint} />
            <ul className="mt-1 space-y-1">
              {slide.remember.map((r) => (
                <li key={r} className="flex items-start gap-1.5 text-[12.5px] leading-snug text-foreground-muted">
                  <FiCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" /> {r}
                </li>
              ))}
            </ul>
            <Sources sources={slide.sources} className="mt-2" />
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.6}>
        <p className="mt-3 text-center text-[13.5px] italic text-foreground-muted">{slide.note}</p>
      </Reveal>
    </SlideFrame>
  );
}

function Row({ label, children, tone, last }: { label: string; children: React.ReactNode; tone?: 'muted'; last?: boolean }) {
  return (
    <div className={cn('grid grid-cols-[104px_1fr] gap-3 py-2', !last && 'border-b border-border/70')}>
      <span className="pt-0.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-accent">{label}</span>
      <div className={cn('text-[14px] leading-snug', tone === 'muted' ? 'text-foreground-muted' : 'text-foreground')}>{children}</div>
    </div>
  );
}

function TamDiagram({
  model,
  hl,
  animate,
}: {
  model: { pu: string; peou: string; intention: string };
  hl: string | null;
  animate: boolean;
}) {
  const accent = 'rgb(var(--accent))';
  const hi = 'rgb(var(--highlight))';
  const node = (x: number, y: number, w: number, text: string, key: string) => (
    <g key={key}>
      <rect x={x} y={y} width={w} height={44} rx={12} fill="rgb(var(--surface))" stroke={accent} strokeWidth={2} />
      <text x={x + w / 2} y={y + 27} textAnchor="middle" fontSize={13} fontWeight={700} fill="rgb(var(--foreground))">
        {text}
      </text>
    </g>
  );
  const arrow = (d: string, id: string, lx: number, ly: number, delay: number) => {
    const on = hl === id;
    return (
      <g key={id}>
        <motion.path
          d={d}
          fill="none"
          stroke={on ? hi : accent}
          strokeWidth={on ? 4 : 2.5}
          markerEnd={on ? 'url(#tam-arrow-hi)' : 'url(#tam-arrow)'}
          initial={animate ? { pathLength: 0 } : false}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, delay }}
        />
        <rect x={lx - 16} y={ly - 12} width={32} height={22} rx={11} fill={on ? hi : 'rgb(var(--background))'} stroke={hi} strokeWidth={1.5} />
        <text x={lx} y={ly + 4} textAnchor="middle" fontSize={12} fontWeight={800} fill={on ? 'white' : hi}>
          {id}
        </text>
      </g>
    );
  };
  return (
    <svg viewBox="0 0 368 190" className="mt-1 w-full" role="img" aria-label="Hypothesis model">
      <defs>
        <marker id="tam-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill={accent} />
        </marker>
        <marker id="tam-arrow-hi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill={hi} />
        </marker>
      </defs>
      {node(4, 128, 168, model.peou, 'peou')}
      {node(4, 18, 168, model.pu, 'pu')}
      {node(214, 73, 150, model.intention, 'int')}
      {arrow('M88,126 L88,66', 'H2', 88, 96, 0.3)}
      {arrow('M172,48 C196,52 200,78 212,88', 'H1', 196, 58, 0.6)}
    </svg>
  );
}

