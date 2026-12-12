// src/components/fc-batch01/slides/layouts/QualitySlides.tsx
'use client';

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiExternalLink,
  FiPlay,
  FiRepeat,
  FiX,
} from 'react-icons/fi';
import { motion } from 'framer-motion';
import type {
  AiUseSlide,
  EthicsSlide,
  FinerSlide,
  QualitySlide,
  VideoSlide,
  WorkflowSlide,
} from '@/data/fc-batch01/types';
import SlideFrame from '../primitives/SlideFrame';
import Reveal from '../primitives/Reveal';
import Icon from '../primitives/Icon';
import Sources from '../primitives/Sources';
import { useIsPrint } from '../primitives/DeckMode';

/* ------------------------------------------------------------------ */
/* Quality traits                                                      */
/* ------------------------------------------------------------------ */

export function Quality({ slide }: { slide: QualitySlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-4 gap-4">
        {slide.traits.map((t, i) => (
          <Reveal key={t.title} delay={0.1 + i * 0.07} from="scale">
            <article className="flex h-[148px] flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Icon name={t.icon} className="h-5 w-5" />
                </span>
                <span className="font-mono text-[22px] font-semibold text-border">{i + 1}</span>
              </div>
              <h3 className="mt-3 font-sans text-[18px] font-bold">{t.title}</h3>
              <p className="mt-1 text-[14px] leading-snug text-foreground-muted">{t.detail}</p>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.75}>
        <div className="mt-6 rounded-3xl bg-accent px-8 py-5 text-white">
          <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-white/70">Key message</p>
          <p className="mt-1 font-serif text-[21px] leading-snug">{slide.keyMessage}</p>
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* FINER                                                               */
/* ------------------------------------------------------------------ */

export function Finer({ slide }: { slide: FinerSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal delay={0.1}>
        <p className="max-w-[900px] text-[16px] leading-relaxed text-foreground-muted">{slide.subtitle}</p>
      </Reveal>
      <div className="mt-6 grid grid-cols-5 gap-4">
        {slide.criteria.map((c, i) => (
          <Reveal key={c.letter} delay={0.2 + i * 0.12}>
            <article className="relative h-[300px] overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-sm">
              <span
                aria-hidden
                className="absolute -bottom-12 -right-3 font-serif text-[190px] font-bold leading-none text-accent/[0.08]"
              >
                {c.letter}
              </span>
              <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-accent font-serif text-[36px] font-bold text-white shadow">
                {c.letter}
              </span>
              <h3 className="relative mt-5 font-sans text-[21px] font-bold">{c.word}</h3>
              <p className="relative mt-2 text-[14.5px] leading-snug text-foreground-muted">{c.asks}</p>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.9}>
        <Sources sources={[slide.source]} className="mt-5" />
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Workflow (9 steps, serpentine)                                      */
/* ------------------------------------------------------------------ */

export function Workflow({ slide }: { slide: WorkflowSlide }) {
  const row1 = slide.steps.slice(0, 5);
  const row2 = slide.steps.slice(5); // drawn right → left

  return (
    <SlideFrame
      eyebrow={slide.eyebrow}
      title={slide.title}
      aside={
        <Reveal delay={0.1} from="right">
          <p className="pb-1 text-[15px] text-foreground-subtle">{slide.subtitle}</p>
        </Reveal>
      }
    >
      <div className="relative">
        {/* Row 1 */}
        <div className="grid grid-cols-5 gap-3">
          {row1.map((s, i) => (
            <Step key={s.title} n={i + 1} step={s} delay={0.15 + i * 0.12} arrow={i < 4 ? 'right' : 'down'} />
          ))}
        </div>
        {/* Row 2 — reversed order so the path snakes back */}
        <div className="mt-9 grid grid-cols-5 gap-3">
          <Reveal delay={1.4} from="scale" className="flex items-center justify-center">
            <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-highlight/50! bg-highlight/5 p-3 text-center">
              <FiRepeat className="h-6 w-6 text-highlight" aria-hidden />
              <p className="mt-2 text-[13px] font-semibold leading-snug text-foreground">Not a straight line</p>
              <p className="mt-1 text-[12px] leading-snug text-foreground-muted">Loop back whenever new evidence appears</p>
            </div>
          </Reveal>
          {[...row2].reverse().map((s) => {
            const n = slide.steps.indexOf(s) + 1;
            return (
              <Step
                key={s.title}
                n={n}
                step={s}
                delay={0.15 + (n - 1) * 0.12}
                arrow={n === 9 ? 'none' : 'left'}
                final={n === 9}
              />
            );
          })}
        </div>
      </div>
      <Reveal delay={1.5}>
        <p className="mt-6 text-center text-[15px] italic text-foreground-muted">{slide.note}</p>
      </Reveal>
    </SlideFrame>
  );
}

function Step({
  n,
  step,
  delay,
  arrow,
  final = false,
}: {
  n: number;
  step: WorkflowSlide['steps'][number];
  delay: number;
  arrow: 'right' | 'left' | 'down' | 'none';
  final?: boolean;
}) {
  return (
    <Reveal delay={delay} from="scale" className="relative">
      <article
        className={
          final
            ? 'h-[158px] rounded-2xl border-2 border-accent! bg-accent p-4 text-white shadow-md'
            : 'h-[158px] rounded-2xl border border-border bg-surface p-4 shadow-sm'
        }
      >
        <div className="flex items-center justify-between">
          <span
            className={
              final
                ? 'flex h-9 w-9 items-center justify-center rounded-lg bg-white/20 text-white'
                : 'flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent'
            }
          >
            <Icon name={step.icon} className="h-[18px] w-[18px]" />
          </span>
          <span className={final ? 'font-mono text-[12px] text-white/80' : 'font-mono text-[12px] text-foreground-subtle'}>
            Step {String(n).padStart(2, '0')}
          </span>
        </div>
        <h3 className="mt-3 font-sans text-[16px] font-bold leading-tight">{step.title}</h3>
        <p className={final ? 'mt-1 text-[13px] leading-snug text-white/85' : 'mt-1 text-[13px] leading-snug text-foreground-muted'}>
          {step.detail}
        </p>
      </article>
      {arrow === 'right' && (
        <FiArrowRight className="absolute -right-[15px] top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-background text-accent" aria-hidden />
      )}
      {arrow === 'left' && (
        <FiArrowLeft className="absolute -left-[15px] top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 rounded-full bg-background text-accent" aria-hidden />
      )}
      {arrow === 'down' && (
        <FiArrowRight className="absolute -bottom-[28px] left-1/2 z-10 h-[18px] w-[18px] -translate-x-1/2 rotate-90 text-accent" aria-hidden />
      )}
    </Reveal>
  );
}

/* ------------------------------------------------------------------ */
/* Short video                                                         */
/* ------------------------------------------------------------------ */

export function Video({ slide }: { slide: VideoSlide }) {
  const isPrint = useIsPrint();
  const [playing, setPlaying] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${slide.youtubeId}`;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1.6fr_1fr] gap-7">
        <Reveal delay={0.15} from="scale">
          <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-border bg-black shadow-lg">
            {playing && !isPrint ? (
              <iframe
                className="absolute inset-0 h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${slide.youtubeId}?autoplay=1&rel=0`}
                title={slide.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="group absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-stone-900 via-stone-800 to-teal-950 text-white"
                aria-label="Play video"
              >
                <svg aria-hidden className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 400 225" preserveAspectRatio="none">
                  <path d="M0 160 Q 100 60 200 120 T 400 80" stroke="white" strokeWidth="1" fill="none" />
                  <path d="M0 190 Q 120 110 220 150 T 400 120" stroke="white" strokeWidth="1" fill="none" />
                </svg>
                {isPrint ? (
                  <div className="relative flex items-center gap-6">
                    <div className="rounded-xl bg-white p-2">
                      <QRCodeSVG value={watchUrl} size={120} marginSize={0} />
                    </div>
                    <p className="max-w-[220px] text-left text-[15px] leading-snug text-white/85">
                      Scan to watch on YouTube
                    </p>
                  </div>
                ) : (
                  <>
                    <motion.span
                      className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white/95 text-teal-800 shadow-xl"
                      animate={{ scale: [1, 1.08, 1] }}
                      transition={{ duration: 1.8, repeat: Infinity }}
                    >
                      <FiPlay className="ml-1 h-8 w-8" aria-hidden />
                    </motion.span>
                    <span className="relative mt-4 text-[15px] font-semibold text-white/90">Play the short video</span>
                  </>
                )}
              </button>
            )}
          </div>
        </Reveal>

        <div className="flex flex-col">
          <Reveal delay={0.25} from="right">
            <p className="text-[16.5px] leading-relaxed text-foreground-muted">{slide.subtitle}</p>
          </Reveal>
          <Reveal delay={0.4} from="right">
            <div className="mt-5 rounded-2xl border border-border bg-surface p-5">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-highlight">Discuss after watching</p>
              <ol className="mt-3 space-y-3">
                {slide.discuss.map((q, i) => (
                  <li key={q} className="flex gap-3 text-[15px] leading-snug">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-highlight/15 text-[12px] font-bold text-highlight">
                      {i + 1}
                    </span>
                    {q}
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
          <Reveal delay={0.55} className="mt-auto">
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-[13px] font-semibold text-foreground-muted hover:border-accent! hover:text-accent"
            >
              <FiExternalLink className="h-3.5 w-3.5" aria-hidden />
              Watch on YouTube
            </a>
            <p className="mt-2 text-[11.5px] leading-snug text-foreground-subtle">{slide.credit}</p>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Ethics                                                              */
/* ------------------------------------------------------------------ */

export function Ethics({ slide }: { slide: EthicsSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1.25fr_1fr] gap-7">
        <div>
          <Reveal delay={0.1}>
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-danger">
              Research misconduct — never acceptable
            </p>
          </Reveal>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {slide.misconduct.map((m, i) => (
              <Reveal key={m.title} delay={0.2 + i * 0.12} from="scale">
                <article className="h-[164px] rounded-2xl border border-danger/25! bg-danger/[0.04] p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-danger/10 text-danger">
                    <FiX className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-3 font-sans text-[17px] font-bold">{m.title}</h3>
                  <p className="mt-1 text-[13px] leading-snug text-foreground-muted">{m.detail}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.55}>
            <p className="mt-6 text-[12px] font-bold uppercase tracking-[0.16em] text-accent">
              Responsible practice — always
            </p>
          </Reveal>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {slide.practices.map((p, i) => (
              <Reveal key={p.title} delay={0.6 + i * 0.1} from="scale">
                <article className="h-[128px] rounded-2xl border border-accent/25! bg-accent-soft/60 p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white">
                    <Icon name={p.icon} className="h-4 w-4" />
                  </span>
                  <h3 className="mt-2 font-sans text-[15.5px] font-bold">{p.title}</h3>
                  <p className="text-[12.5px] leading-snug text-foreground-muted">{p.detail}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="flex flex-col">
          <Reveal delay={0.3} from="right">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">
              Why it matters — the evidence
            </p>
          </Reveal>
          <div className="mt-3 space-y-3">
            {slide.stats.map((s, i) => (
              <Reveal key={s.label} delay={0.4 + i * 0.15} from="right">
                <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 py-5 shadow-sm">
                  <p className="w-[136px] shrink-0 font-serif text-[30px] font-semibold leading-none text-highlight">
                    {s.value}
                  </p>
                  <p className="text-[13.5px] leading-snug text-foreground-muted">{s.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.9} className="mt-auto">
            <Sources sources={slide.sources} />
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Responsible AI                                                      */
/* ------------------------------------------------------------------ */

export function AiUse({ slide }: { slide: AiUseSlide }) {
  const isPrint = useIsPrint();

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1.15fr_1fr] gap-7">
        <div className="space-y-4">
          <Reveal delay={0.1}>
            <div className="rounded-2xl border border-accent/25! bg-surface p-5">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Do</p>
              <ul className="mt-2 space-y-2">
                {slide.dos.map((d) => (
                  <li key={d} className="flex items-start gap-2.5 text-[15px] leading-snug">
                    <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.25}>
            <div className="rounded-2xl border border-danger/25! bg-danger/[0.04] p-5">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-danger">Don’t</p>
              <ul className="mt-2 space-y-2">
                {slide.donts.map((d) => (
                  <li key={d} className="flex items-start gap-2.5 text-[15px] leading-snug">
                    <FiX className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.35} from="right">
          <div className="h-full rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Evidence</p>
            <h3 className="mt-1 font-sans text-[17px] font-bold leading-snug">{slide.study.title}</h3>
            <div className="mt-5 space-y-5">
              {slide.study.bars.map((b, i) => (
                <div key={b.name}>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[14px] font-semibold">{b.name}</span>
                    <span className="font-serif text-[28px] font-semibold text-highlight">{b.value}%</span>
                  </div>
                  <div className="mt-1.5 h-4 overflow-hidden rounded-full bg-surface-muted">
                    <motion.div
                      className="h-full rounded-full bg-highlight"
                      initial={isPrint ? false : { width: 0 }}
                      animate={{ width: `${b.value}%` }}
                      transition={{ duration: 1, delay: 0.6 + i * 0.25, ease: 'easeOut' }}
                      style={isPrint ? { width: `${b.value}%` } : undefined}
                    />
                  </div>
                  <p className="mt-1 text-[12px] text-foreground-subtle">of citations were fabricated</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[12.5px] leading-snug text-foreground-muted">{slide.study.caption}</p>
          </div>
        </Reveal>
      </div>

      <div className="mt-5 flex items-end justify-between gap-6">
        <Reveal delay={0.8}>
          <p className="border-l-4 border-accent! pl-4 font-serif text-[19px] leading-snug">{slide.keyMessage}</p>
        </Reveal>
        <Reveal delay={0.9}>
          <Sources sources={slide.sources} className="max-w-[460px] justify-end text-right" />
        </Reveal>
      </div>
    </SlideFrame>
  );
}
