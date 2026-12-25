// src/components/fc-batch01/slides/layouts/class-02/ReadingC2.tsx
'use client';

// Session 02 · evaluating papers, the literature matrix, summary vs
// synthesis, and the wrap-up with the take-home challenge.

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertOctagon, FiCheck, FiChevronDown, FiExternalLink, FiStar, FiX } from 'react-icons/fi';
import type {
  C2EvaluateSlide,
  C2MatrixSlide,
  C2SynthesisSlide,
  C2WrapUpSlide,
} from '@/data/fc-batch01/class-02/slide-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Icon from '../../primitives/Icon';
import Sources from '../../primitives/Sources';
import { useDeckMode, useIsPrint } from '../../primitives/DeckMode';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Evaluate a paper                                                    */
/* ------------------------------------------------------------------ */

export function C2Evaluate({ slide }: { slide: C2EvaluateSlide }) {
  const isPrint = useIsPrint();
  const [open, setOpen] = useState<boolean[]>(() => slide.questions.map(() => false));

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_380px] gap-5">
        <div className="space-y-2.5">
          {slide.questions.map((q, i) => {
            const shown = isPrint || open[i];
            return (
              <Reveal key={q.q} delay={0.08 + i * 0.07} from="left">
                <button
                  type="button"
                  disabled={isPrint}
                  onClick={() => setOpen((o) => o.map((v, j) => (j === i ? !v : v)))}
                  className={cn(
                    'flex h-[76px] w-full items-center gap-4 rounded-2xl border px-4 text-left transition-colors',
                    shown ? 'border-accent/50! bg-surface shadow-sm' : 'border-border bg-surface hover:border-accent/40!',
                  )}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <Icon name={q.icon} className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-bold leading-tight">{q.q}</span>
                    <AnimatePresence initial={false}>
                      {shown && (
                        <motion.span
                          initial={isPrint ? false : { opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="mt-0.5 block text-[13.5px] leading-snug text-foreground-muted"
                        >
                          Look for: {q.look}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                  {!isPrint && <FiChevronDown className={cn('h-4 w-4 shrink-0 text-foreground-subtle transition-transform', shown && 'rotate-180')} />}
                </button>
              </Reveal>
            );
          })}
        </div>
        <div className="space-y-3">
          <Reveal delay={0.3} from="right">
            <div className="rounded-2xl border border-danger/30! bg-danger/[0.04] p-4">
              <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-danger">
                <FiAlertOctagon className="h-4 w-4" /> Red flags
              </p>
              <ul className="mt-2 space-y-1.5">
                {slide.redFlags.map((r) => (
                  <li key={r} className="flex items-start gap-2 text-[13.5px] leading-snug text-foreground-muted">
                    <FiX className="mt-0.5 h-4 w-4 shrink-0 text-danger" /> {r}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.4} from="right">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Free checking tools</p>
              <ul className="mt-2 space-y-2">
                {slide.tools.map((t) => (
                  <li key={t.name}>
                    <a href={t.url} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-2 rounded-xl bg-surface-muted/70 px-3 py-2 hover:bg-accent-soft">
                      <span>
                        <span className="block text-[13.5px] font-bold">{t.name}</span>
                        <span className="block text-[12px] text-foreground-muted">{t.use}</span>
                      </span>
                      <FiExternalLink className="h-3.5 w-3.5 text-foreground-subtle group-hover:text-accent" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Sources sources={slide.sources} />
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Literature review matrix                                            */
/* ------------------------------------------------------------------ */

/**
 * One box of the worked row: empty at first, the presenter types in it.
 * "show ★" puts the prepared answer in its place; "hide ★" brings the
 * presenter's own text back.
 */
function MatrixBox({
  label,
  answer,
  bold,
  value,
  onChange,
}: {
  label: string;
  answer: string;
  bold: boolean;
  value: string;
  onChange: (v: string) => void;
}) {
  const [shown, setShown] = useState(false);
  const text = cn('leading-snug', bold ? 'text-[13px] font-bold' : 'text-[12.5px]');

  return (
    <div className="flex flex-col gap-1.5">
      {shown ? (
        <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn('h-[124px] px-1.5 py-1', text)}>
          {answer}
        </motion.p>
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          // Selecting text by touch must not swipe to another slide.
          onTouchStart={(e) => e.stopPropagation()}
          aria-label={label}
          placeholder="Write here…"
          spellCheck={false}
          className={cn(
            'block h-[124px] w-full resize-none rounded-lg border border-border bg-surface px-1.5 py-1 text-foreground outline-none placeholder:font-normal placeholder:text-foreground-subtle/60 focus:border-accent!',
            text,
          )}
        />
      )}
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-pressed={shown}
        aria-label={`${shown ? 'Hide' : 'Show'} the prepared answer: ${label}`}
        className={cn(
          'self-start rounded-full border border-highlight/40! px-2.5 py-0.5 text-[11.5px] font-semibold text-highlight hover:bg-highlight/10',
          shown && 'bg-highlight/10',
        )}
      >
        {shown ? 'hide' : 'show'} ★
      </button>
    </div>
  );
}

export function C2Matrix({ slide }: { slide: C2MatrixSlide }) {
  const isPrint = useIsPrint();
  const { meta } = useDeckMode();
  // The presenter's text stays in this browser tab, separately for each
  // batch, so it survives moving between slides and a page refresh.
  const storeKey = `fc-matrix:${meta.exitHref}:${meta.slug}`;
  const [typed, setTyped] = useState<string[]>([]);
  // The other papers' rows stay hidden until "Load Example" is clicked.
  const [example, setExample] = useState(false);
  const rows = isPrint || example ? slide.rows : slide.rows.slice(0, 1);

  useEffect(() => {
    if (isPrint) return;
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem(storeKey) ?? '[]');
      if (Array.isArray(saved)) setTyped(saved.map((v) => (typeof v === 'string' ? v : '')));
    } catch {
      /* storage not available */
    }
  }, [isPrint, storeKey]);

  const type = (ci: number, v: string) => {
    const next = slide.columns.map((_, i) => (i === ci ? v : (typed[i] ?? '')));
    setTyped(next);
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(next));
    } catch {
      /* storage not available */
    }
  };

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal>
        <p className="text-[16px] text-foreground-muted">{slide.intro}</p>
      </Reveal>
      <Reveal delay={0.1}>
        <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          <table className="w-full table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[120px]" />
              <col />
              <col />
              <col />
              <col />
              <col />
              <col />
            </colgroup>
            <thead>
              <tr className="bg-accent text-white">
                {slide.columns.map((c) => (
                  <th key={c} className="px-2.5 py-2 text-[12px] font-bold uppercase leading-tight tracking-wide">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => {
                const worked = ri === 0;
                return (
                  <tr key={row[0]} className={cn('border-t border-border align-top', worked ? 'bg-accent-soft/30' : 'bg-surface')}>
                    {row.map((cell, ci) => (
                      <td key={ci} className={cn(worked && !isPrint ? 'px-1.5 py-2' : 'px-2.5 py-2', worked ? 'h-[112px]' : 'h-[46px]')}>
                        {worked && !isPrint ? (
                          <MatrixBox
                            label={slide.columns[ci]}
                            answer={cell}
                            bold={ci === 0}
                            value={typed[ci] ?? ''}
                            onChange={(v) => type(ci, v)}
                          />
                        ) : (
                          <motion.span
                            initial={isPrint ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: (ri - 1) * 0.15 }}
                            className={cn(
                              'block leading-snug',
                              ci === 0 ? 'text-[13px] font-bold' : 'text-[12.5px]',
                              !worked && ci > 0 && 'text-foreground-subtle',
                              !worked && ci === row.length - 1 && 'rounded-md bg-highlight/10 px-1.5 py-0.5 font-semibold text-highlight',
                            )}
                          >
                            {cell}
                          </motion.span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Reveal>
      {!isPrint && (
        <Reveal delay={0.3}>
          <button
            type="button"
            onClick={() => setExample((v) => !v)}
            aria-expanded={example}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-accent/50! px-4 py-1.5 text-[13px] font-semibold text-accent hover:bg-accent-soft"
          >
            <FiChevronDown className={cn('h-4 w-4 transition-transform', example && 'rotate-180')} />
            {example ? 'Hide Example' : 'Load Example'}
          </button>
        </Reveal>
      )}
      <Reveal delay={0.4}>
        <p className="mt-3 text-[13.5px] italic text-foreground-muted">{slide.note}</p>
      </Reveal>
      <Reveal delay={0.5}>
        <Sources sources={slide.sources} className="mt-2" />
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Summary vs synthesis                                                */
/* ------------------------------------------------------------------ */

const SYN_MARKS = ['different deep learning architectures', 'While', 'differences in dataset composition, evaluation strategies and model generalisability'];

function Marked({ text, marks }: { text: string; marks: string[] }) {
  const re = new RegExp(`(${marks.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return (
    <>
      {text.split(re).map((p, i) =>
        marks.includes(p) ? (
          <mark key={i} className="rounded bg-highlight/20 px-0.5 text-foreground">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function C2Synthesis({ slide }: { slide: C2SynthesisSlide }) {
  const isPrint = useIsPrint();
  const [mode, setMode] = useState<'summary' | 'synthesis'>(isPrint ? 'synthesis' : 'summary');
  const [pack, setPack] = useState(isPrint);

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_330px] gap-5">
        <div>
          {!isPrint && (
            <div className="inline-flex rounded-full border border-border bg-surface p-1">
              {(['summary', 'synthesis'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={cn(
                    'rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors',
                    mode === m ? (m === 'summary' ? 'bg-danger text-white' : 'bg-accent text-white') : 'text-foreground-muted',
                  )}
                >
                  {m === 'summary' ? '✗ Summary-only' : '✓ Synthesis'}
                </button>
              ))}
            </div>
          )}
          <div className="relative mt-3 h-[200px]">
            <AnimatePresence mode="wait">
              {mode === 'summary' ? (
                <motion.div
                  key="s"
                  initial={{ opacity: 0, rotateX: -12 }}
                  animate={{ opacity: 1, rotateX: 0 }}
                  exit={{ opacity: 0, rotateX: 12 }}
                  className="absolute inset-0 rounded-2xl border-2 border-dashed border-danger/40! bg-danger/[0.03] p-5"
                >
                  <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-danger">Instead of writing…</p>
                  <div className="mt-3 space-y-2">
                    {slide.summary.split('. ').map((s) => (
                      <p key={s} className="rounded-lg bg-surface px-3 py-1.5 font-serif text-[18px] italic text-foreground-muted shadow-sm">
                        {s.replace(/\.$/, '')}.
                      </p>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="y"
                  initial={isPrint ? false : { opacity: 0, rotateX: -12 }}
                  animate={{ opacity: 1, rotateX: 0 }}
                  exit={{ opacity: 0, rotateX: 12 }}
                  className="absolute inset-0 rounded-2xl border-2 border-accent/50! bg-accent-soft/40 p-5"
                >
                  <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Write…</p>
                  <p className="mt-2 font-serif text-[19px] leading-relaxed">
                    “<Marked text={slide.synthesis} marks={SYN_MARKS} />”
                  </p>
                  <p className="mt-2 text-[12px] text-foreground-subtle">
                    <mark className="rounded bg-highlight/20 px-1">Highlighted</mark> = groups studies · compares them · names what is unresolved
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-3">
            {!isPrint && (
              <button
                type="button"
                onClick={() => setPack((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-full border border-highlight/40! px-3.5 py-1 text-[12.5px] font-semibold text-highlight hover:bg-highlight/10"
              >
                <FiStar className="h-3.5 w-3.5" /> {pack ? 'Hide' : 'Show'} a synthesis from today’s papers
              </button>
            )}
            <AnimatePresence>
              {pack && (
                <motion.div
                  initial={isPrint ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <p className="mt-2 rounded-2xl border border-highlight/40! bg-highlight/[0.06] px-4 py-3 text-[14px] leading-relaxed text-foreground">
                    {slide.packExample}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <Reveal delay={0.2} from="right">
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">A good literature review should…</p>
            <ul className="mt-2.5 space-y-2">
              {slide.checklist.map((c) => (
                <li key={c} className="flex items-start gap-2 text-[14px] leading-snug text-foreground-muted">
                  <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {c}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-3 rounded-2xl bg-accent px-4 py-3 text-white shadow-md">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">Key message</p>
            <p className="mt-1 font-serif text-[17px] leading-snug">{slide.keyMessage}</p>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.5}>
        <Sources sources={slide.sources} className="mt-3" />
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Wrap-up + take-home challenge                                       */
/* ------------------------------------------------------------------ */

export function C2WrapUp({ slide }: { slide: C2WrapUpSlide }) {
  const isPrint = useIsPrint();
  const [done, setDone] = useState<boolean[]>(() => slide.outcomes.map(() => false));
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_420px] gap-5">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">By the end of this session, you should be able to…</p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {slide.outcomes.map((o, i) => {
              const on = isPrint || done[i];
              return (
                <Reveal key={o} delay={0.05 + i * 0.05} from="scale">
                  <button
                    type="button"
                    disabled={isPrint}
                    onClick={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                    className={cn(
                      'flex h-[86px] w-full items-start gap-2 rounded-xl border p-3 text-left transition-colors',
                      on ? 'border-accent/50! bg-accent-soft/60' : 'border-border bg-surface hover:border-accent/40!',
                    )}
                  >
                    <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2', on ? 'border-accent! bg-accent text-white' : 'border-border')}>
                      {on && <FiCheck className="h-3 w-3" />}
                    </span>
                    <span className="text-[13.5px] font-medium leading-snug">{o}</span>
                  </button>
                </Reveal>
              );
            })}
          </div>
        </div>
        <Reveal delay={0.3} from="right">
          <div className="min-h-[310px] rounded-2xl border border-highlight/40! bg-highlight/[0.06] p-5">
            <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.16em] text-highlight">
              <Icon name="flag" className="h-4 w-4" /> Your take-home challenge
            </p>
            <p className="mt-0.5 text-[13px] text-foreground-muted">Before the next class:</p>
            <ol className={cn('mt-3', slide.challenge.length > 5 ? 'grid grid-cols-2 gap-x-3 gap-y-2' : 'space-y-2.5')}>
              {slide.challenge.map((c, i) => (
                <li key={c} className={cn('flex items-start gap-3 font-medium leading-snug', slide.challenge.length > 5 ? 'text-[13.5px]' : 'text-[14.5px]')}>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-highlight text-[12px] font-bold text-white">{i + 1}</span>
                  {c}
                </li>
              ))}
            </ol>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.7}>
        <div className="mt-4 rounded-2xl bg-gradient-to-r from-accent to-teal-900 px-6 py-4 text-center text-white shadow-md">
          <p className="font-serif text-[21px] italic leading-snug">“{slide.finalThought}”</p>
        </div>
      </Reveal>
    </SlideFrame>
  );
}
