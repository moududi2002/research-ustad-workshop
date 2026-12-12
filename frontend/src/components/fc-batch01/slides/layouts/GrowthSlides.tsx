// src/components/fc-batch01/slides/layouts/GrowthSlides.tsx
'use client';

import Image from 'next/image';
import { QRCodeSVG } from 'qrcode.react';
import {
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiExternalLink,
  FiMessageCircle,
  FiX,
} from 'react-icons/fi';
import type {
  ChallengesSlide,
  ClosingSlide,
  MistakesSlide,
  OpportunitiesSlide,
  ReferencesSlide,
  RoadmapSlide,
  TakeawaysSlide,
  ThreePassSlide,
} from '@/data/fc-batch01/types';
import SlideFrame from '../primitives/SlideFrame';
import Reveal from '../primitives/Reveal';
import Icon from '../primitives/Icon';
import Sources from '../primitives/Sources';
import { useDeckMode } from '../primitives/DeckMode';

/* ------------------------------------------------------------------ */
/* Challenges → solutions                                              */
/* ------------------------------------------------------------------ */

export function Challenges({ slide }: { slide: ChallengesSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="mb-2 grid grid-cols-2 gap-x-6 px-1 text-[11px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">
        <div className="grid grid-cols-[1fr_28px_1.15fr] gap-3">
          <span>Challenge</span>
          <span />
          <span className="text-accent">Try this</span>
        </div>
        <div className="grid grid-cols-[1fr_28px_1.15fr] gap-3">
          <span>Challenge</span>
          <span />
          <span className="text-accent">Try this</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3">
        {slide.items.map((it, i) => (
          <Reveal key={it.challenge} delay={0.1 + i * 0.07} from={i % 2 ? 'right' : 'left'}>
            <div className="grid h-[76px] grid-cols-[1fr_28px_1.15fr] items-center gap-3 rounded-2xl border border-border bg-surface px-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-foreground-subtle">
                  <Icon name={it.icon} className="h-[18px] w-[18px]" />
                </span>
                <p className="text-[14.5px] font-semibold leading-snug">{it.challenge}</p>
              </div>
              <FiArrowRight className="h-5 w-5 text-accent" aria-hidden />
              <p className="text-[14px] leading-snug text-foreground-muted">{it.solution}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Three-pass method                                                   */
/* ------------------------------------------------------------------ */

export function ThreePass({ slide }: { slide: ThreePassSlide }) {
  const depth = ['w-1/3', 'w-2/3', 'w-full'];
  return (
    <SlideFrame
      eyebrow={slide.eyebrow}
      title={slide.title}
      aside={
        <Reveal delay={0.1} from="right">
          <p className="max-w-[300px] pb-1 text-right text-[14px] text-foreground-subtle">{slide.subtitle}</p>
        </Reveal>
      }
    >
      <div className="grid grid-cols-3 gap-4">
        {slide.passes.map((p, i) => (
          <Reveal key={p.name} delay={0.15 + i * 0.18}>
            <article className="h-[300px] rounded-3xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-serif text-[46px] font-semibold leading-none text-accent">{i + 1}</span>
                <span className="rounded-full bg-highlight/10 px-3 py-1 text-[12px] font-bold text-highlight">{p.time}</span>
              </div>
              <h3 className="mt-2 font-sans text-[19px] font-bold">{p.name}</h3>
              <p className="text-[13.5px] font-medium text-foreground-subtle">Goal: {p.goal}</p>
              <div className="mt-3 h-2 rounded-full bg-surface-muted">
                <div className={`h-full rounded-full bg-accent ${depth[i]}`} />
              </div>
              <ul className="mt-4 space-y-2">
                {p.steps.map((s) => (
                  <li key={s} className="flex items-start gap-2 text-[14px] leading-snug text-foreground-muted">
                    <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {s}
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.8}>
        <div className="mt-5 flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 py-3">
          <p className="shrink-0 text-[13px] font-bold">After pass 1, answer the five Cs:</p>
          <div className="flex flex-wrap gap-2">
            {slide.fiveCs.map((c) => (
              <span key={c} className="rounded-full bg-accent-soft px-3 py-1 text-[13px] font-semibold text-accent">
                {c}
              </span>
            ))}
          </div>
        </div>
      </Reveal>
      <Reveal delay={0.9}>
        <Sources sources={[slide.source]} className="mt-3" />
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Beginner mistakes                                                   */
/* ------------------------------------------------------------------ */

export function Mistakes({ slide }: { slide: MistakesSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_300px] gap-7">
        <ul className="space-y-2.5">
          {slide.mistakes.map((m, i) => (
            <Reveal as="li" key={m.mistake} delay={0.1 + i * 0.08} from="left">
              <div className="grid grid-cols-[1fr_1fr] overflow-hidden rounded-xl border border-border bg-surface">
                <p className="flex items-center gap-2.5 px-4 py-2.5 text-[14.5px] text-foreground-muted line-through decoration-danger/40">
                  <FiX className="h-4 w-4 shrink-0 text-danger" aria-hidden />
                  {m.mistake}
                </p>
                <p className="flex items-center gap-2.5 border-l border-border bg-accent-soft/50 px-4 py-2.5 text-[14.5px] font-semibold">
                  <FiCheck className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                  {m.better}
                </p>
              </div>
            </Reveal>
          ))}
        </ul>
        <Reveal delay={0.7} from="right">
          <div className="flex h-full flex-col justify-center rounded-3xl bg-accent p-7 text-white">
            <span className="font-serif text-[72px] leading-none text-white/30">“</span>
            <p className="-mt-6 font-serif text-[28px] leading-snug">{slide.keyMessage}</p>
            <p className="mt-4 text-[14px] leading-relaxed text-white/80">
              Mistakes are part of the journey — but avoidable ones should be minimised.
            </p>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Opportunities                                                       */
/* ------------------------------------------------------------------ */

export function Opportunities({ slide }: { slide: OpportunitiesSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_1fr_300px] gap-4">
        {slide.columns.map((c, i) => (
          <Reveal key={c.heading} delay={0.12 + i * 0.15}>
            <article className="h-[330px] rounded-3xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white">
                  <Icon name={c.icon} className="h-5 w-5" />
                </span>
                <h3 className="font-sans text-[19px] font-bold">{c.heading}</h3>
              </div>
              <ul className="mt-4 space-y-2.5">
                {c.points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-[14.5px] leading-snug text-foreground-muted">
                    <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
        <Reveal delay={0.4} from="right">
          <div className="relative h-[330px] overflow-hidden rounded-3xl">
            <Image src={slide.image} alt="Students collaborating around a table" fill sizes="300px" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <p className="absolute bottom-4 left-5 right-5 text-[14px] font-medium leading-snug text-white">
              Research is a team sport — start by joining one.
            </p>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.6}>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Look for</span>
          {slide.opportunities.map((o) => (
            <span key={o} className="rounded-full border border-border bg-surface px-3 py-1 text-[13px] font-medium">
              {o}
            </span>
          ))}
        </div>
      </Reveal>
      <Reveal delay={0.75}>
        <p className="mt-3 text-[13.5px] italic text-highlight">Note: {slide.note}</p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Roadmap staircase                                                   */
/* ------------------------------------------------------------------ */

export function Roadmap({ slide }: { slide: RoadmapSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="flex h-[340px] items-end gap-3">
        {slide.stages.map((s, i) => (
          <Reveal key={s.name} delay={0.12 + i * 0.13} className="flex-1" style={{ height: `${54 + i * 9.2}%` }}>
            <article
              className="flex h-full flex-col rounded-t-2xl border border-b-0 border-border p-4"
              style={{ background: `rgb(var(--accent) / ${0.06 + i * 0.05})` }}
            >
              <p className="font-mono text-[12px] font-semibold text-accent">Stage {String(i + 1).padStart(2, '0')}</p>
              <h3 className="mt-0.5 font-sans text-[17px] font-bold leading-tight">{s.name}</h3>
              <ul className="mt-2 space-y-1">
                {s.points.map((p) => (
                  <li key={p} className="text-[12.5px] leading-snug text-foreground-muted">
                    · {p}
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
      </div>
      <div className="h-1.5 rounded-full bg-accent" />
      <Reveal delay={0.95}>
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-3">
          <p className="shrink-0 text-[13px] font-bold">Your roadmap should include:</p>
          <div className="flex flex-wrap gap-2">
            {slide.include.map((x) => (
              <span key={x} className="rounded-full bg-accent-soft px-3 py-1 text-[12.5px] font-semibold text-accent">
                {x}
              </span>
            ))}
          </div>
        </div>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Takeaways                                                           */
/* ------------------------------------------------------------------ */

export function Takeaways({ slide }: { slide: TakeawaysSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_380px] gap-8">
        <ol className="grid grid-cols-2 gap-3">
          {slide.items.map((t, i) => (
            <Reveal as="li" key={t} delay={0.1 + i * 0.1} from="scale">
              <div className="flex h-[124px] items-start gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[14px] font-bold text-white">
                  {i + 1}
                </span>
                <p className="text-[17px] font-medium leading-snug">{t}</p>
              </div>
            </Reveal>
          ))}
        </ol>
        <Reveal delay={0.75} from="right">
          <blockquote className="flex h-[400px] flex-col justify-center rounded-3xl bg-gradient-to-br from-accent to-teal-900 p-7 text-white shadow-lg">
            <span className="font-serif text-[72px] leading-none text-white/30">“</span>
            <p className="-mt-6 font-serif text-[22px] leading-snug">{slide.closing}</p>
          </blockquote>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Discussion & Q&A                                                    */
/* ------------------------------------------------------------------ */

export function Closing({ slide }: { slide: ClosingSlide }) {
  const { meta } = useDeckMode();
  const session = meta.session;
  return (
    <SlideFrame bare>
      <div className="absolute inset-0 bg-gradient-to-br from-accent-soft via-background to-background" />
      <div className="relative z-10 grid h-full grid-cols-[1.2fr_1fr] gap-12 px-20 py-16">
        <div className="flex flex-col">
          <Reveal from="left">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-white">
              <FiMessageCircle className="h-7 w-7" aria-hidden />
            </span>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="mt-6 font-serif text-[68px] font-medium leading-none tracking-tight">{slide.title}</h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-4 text-[20px] text-foreground-muted">{slide.subtitle}</p>
          </Reveal>
          <ol className="mt-8 space-y-3">
            {slide.discussion.map((q, i) => (
              <Reveal as="li" key={q} delay={0.35 + i * 0.12} from="left">
                <p className="flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 py-3.5 text-[17px] font-medium shadow-sm">
                  <span className="font-mono text-[13px] text-accent">Q{i + 1}</span>
                  {q}
                </p>
              </Reveal>
            ))}
          </ol>
        </div>

        <div className="flex flex-col justify-center gap-5">
          <Reveal delay={0.5} from="right">
            <div className="rounded-3xl bg-accent p-6 text-white shadow-lg">
              <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-white/70">{slide.next.label}</p>
              <p className="mt-2 font-serif text-[23px] leading-snug">{slide.next.title}</p>
              <p className="mt-3 flex items-center gap-2 text-[14px] text-white/85">
                <FiCalendar className="h-4 w-4" aria-hidden />
                {slide.next.date}
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.65} from="right">
            <div className="flex items-center gap-5 rounded-3xl border border-border bg-surface p-5">
              <div className="rounded-xl bg-white p-2">
                <QRCodeSVG value={slide.website} size={96} marginSize={0} />
              </div>
              <div>
                <p className="flex items-center gap-2 text-[15px] font-bold">
                  <Image src="/RU_logo.png" alt="" width={20} height={20} />
                  Research Ustad
                </p>
                <a
                  href={slide.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-[14px] text-accent underline underline-offset-2"
                >
                  {slide.website.replace(/^https?:\/\//, '')}
                  <FiExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
                <p className="mt-1 text-[13px] text-foreground-subtle">Thank you for joining {session}.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* References                                                          */
/* ------------------------------------------------------------------ */

export function References({ slide }: { slide: ReferencesSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <Reveal delay={0.1}>
        <ol className="columns-2 gap-8 text-[12.5px] leading-snug text-foreground-muted">
          {slide.references.map((r, i) => (
            <li key={r.text} className="mb-2.5 flex break-inside-avoid gap-2.5">
              <span className="w-5 shrink-0 font-mono text-[11px] text-foreground-subtle">{i + 1}.</span>
              <span>
                {r.text}{' '}
                {r.url && (
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all text-accent underline decoration-accent/30 underline-offset-2"
                  >
                    {r.url.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </span>
            </li>
          ))}
        </ol>
      </Reveal>
    </SlideFrame>
  );
}
