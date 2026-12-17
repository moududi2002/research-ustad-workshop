// src/components/fc-batch01/slides/layouts/ConceptSlides.tsx
'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from 'recharts';
import { FiArrowRight, FiCheck } from 'react-icons/fi';
import type {
  CaseStudySlide,
  CompareSlide,
  DefinitionSlide,
  PillarsSlide,
  StatChartSlide,
  TaxonomySlide,
} from '@/data/fc-batch01/types';
import SlideFrame from '../primitives/SlideFrame';
import Reveal from '../primitives/Reveal';
import Icon from '../primitives/Icon';
import Sources from '../primitives/Sources';
import { useIsPrint } from '../primitives/DeckMode';

/* ------------------------------------------------------------------ */
/* Definition + components flow                                        */
/* ------------------------------------------------------------------ */

export function Definition({ slide }: { slide: DefinitionSlide }) {
  const isPrint = useIsPrint();
  const reduce = useReducedMotion();

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1.25fr_1fr] gap-6">
        <Reveal delay={0.1}>
          <blockquote className="relative flex h-full flex-col justify-center rounded-3xl bg-accent px-8 py-6 text-white shadow-md">
            <span aria-hidden className="absolute -top-4 left-6 font-serif text-[90px] leading-none text-white/25">
              “
            </span>
            <p className="relative font-serif text-[23px] leading-snug">{slide.definition}</p>
          </blockquote>
        </Reveal>
        <Reveal delay={0.2}>
          <div className="h-full rounded-3xl border border-border bg-surface px-6 py-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">
              The official yardstick
            </p>
            <p className="mt-2 text-[15px] leading-snug text-foreground-muted">
              The OECD defines R&amp;D as{' '}
              <em className="font-serif text-[16px] not-italic text-foreground">
                “{slide.officialDefinition.text}…”
              </em>
            </p>
            <p className="mt-3 text-[12.5px] font-semibold text-foreground">It must be all five:</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {slide.criteria.map((c) => (
                <span key={c} className="rounded-full bg-accent-soft px-2.5 py-1 text-[12px] font-semibold text-accent">
                  {c}
                </span>
              ))}
            </div>
            <Sources sources={[slide.officialDefinition.source]} className="mt-3" />
          </div>
        </Reveal>
      </div>

      {/* Flow of five components */}
      <div className="relative mt-7">
        <p className="mb-3 text-[12px] font-bold uppercase tracking-[0.18em] text-foreground-subtle">
          Key components of research
        </p>
        <div className="relative grid grid-cols-5 gap-4">
          <svg aria-hidden className="absolute left-[10%] right-[10%] top-[34px] h-2 w-[80%] overflow-visible" preserveAspectRatio="none">
            <motion.line
              x1="0"
              y1="4"
              x2="100%"
              y2="4"
              stroke="rgb(var(--accent) / 0.4)"
              strokeWidth="3"
              strokeDasharray="6 8"
              initial={isPrint || reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, delay: 0.4 }}
            />
          </svg>
          {slide.components.map((c, i) => (
            <Reveal key={c.title} delay={0.4 + i * 0.18} from="scale" className="relative flex flex-col items-center text-center">
              <span className="relative z-10 flex h-[70px] w-[70px] items-center justify-center rounded-full border-4 border-background! bg-surface text-accent shadow-md ring-2 ring-accent/30">
                <Icon name={c.icon} className="h-7 w-7" />
              </span>
              <span className="mt-1 font-mono text-[11px] text-foreground-subtle">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="font-sans text-[17px] font-bold">{c.title}</h3>
              <p className="mt-1 text-[13px] leading-snug text-foreground-muted">{c.detail}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Search vs research                                                  */
/* ------------------------------------------------------------------ */

export function Compare({ slide }: { slide: CompareSlide }) {
  const sides = [
    { ...slide.left, tone: 'muted' as const },
    { ...slide.right, tone: 'accent' as const },
  ];

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="relative grid grid-cols-2 gap-14">
        <Reveal delay={0.5} from="scale" className="absolute left-1/2 top-[110px] z-20 -translate-x-1/2">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-surface font-serif text-[18px] font-semibold italic text-foreground-subtle shadow-md">
            vs
          </span>
        </Reveal>
        {sides.map((s, i) => (
          <Reveal key={s.heading} delay={0.15 + i * 0.2} from={i === 0 ? 'left' : 'right'}>
            <article
              className={
                s.tone === 'accent'
                  ? 'h-[300px] rounded-3xl border-2 border-accent! bg-surface p-7 shadow-lg'
                  : 'h-[300px] rounded-3xl border border-border bg-surface-muted/60 p-7'
              }
            >
              <div className="flex items-center gap-3">
                <span
                  className={
                    s.tone === 'accent'
                      ? 'flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-white'
                      : 'flex h-11 w-11 items-center justify-center rounded-xl bg-surface text-foreground-subtle'
                  }
                >
                  <Icon name={s.icon} className="h-5 w-5" />
                </span>
                <h3 className="font-sans text-[21px] font-bold">{s.heading}</h3>
              </div>
              <p className="mt-4 text-[17px] leading-relaxed text-foreground-muted">{s.text}</p>
              <div className="mt-5 rounded-2xl border border-dashed border-border bg-background/70 p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">
                  {s.tone === 'accent' ? 'Research question' : 'General question'}
                </p>
                <p className="mt-1.5 font-serif text-[19px] leading-snug text-foreground">{s.example}</p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.8}>
        <p className="mx-auto mt-7 max-w-[900px] rounded-2xl bg-highlight/10 px-6 py-4 text-center text-[17px] font-medium text-foreground">
          💡 {slide.takeaway}
        </p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Pillars (why research matters)                                      */
/* ------------------------------------------------------------------ */

export function Pillars({ slide }: { slide: PillarsSlide }) {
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
      <div className="grid grid-cols-4 gap-4">
        {slide.pillars.map((p, i) => (
          <Reveal key={p.title} delay={0.15 + i * 0.12}>
            <article className="group relative h-[340px] overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-sm">
              <span className="absolute inset-x-0 top-0 h-1.5 bg-accent" style={{ opacity: 0.35 + i * 0.2 }} />
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Icon name={p.icon} className="h-6 w-6" />
              </span>
              <p className="mt-4 font-mono text-[12px] text-foreground-subtle">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="font-sans text-[19px] font-bold leading-snug">{p.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {p.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2 text-[14.5px] leading-snug text-foreground-muted">
                    <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {pt}
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.7}>
        <p className="mt-7 border-l-4 border-highlight! pl-5 font-serif text-[22px] leading-snug text-foreground">
          {slide.keyMessage}
        </p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Case study (ORS)                                                    */
/* ------------------------------------------------------------------ */

export function CaseStudy({ slide }: { slide: CaseStudySlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid h-full grid-cols-[1.35fr_1fr] gap-8">
        <div className="flex flex-col">
          <Reveal delay={0.1}>
            <p className="text-[16.5px] leading-relaxed text-foreground-muted">{slide.subtitle}</p>
          </Reveal>
          <ol className="relative mt-5 space-y-4 border-l-2 border-accent/30! pl-7">
            {slide.timeline.map((t, i) => (
              <Reveal as="li" key={t.year} delay={0.25 + i * 0.18} from="left" className="relative">
                <span className="absolute -left-[39px] top-0.5 flex h-[22px] w-[22px] items-center justify-center rounded-full border-4 border-background! bg-accent" />
                <p className="font-mono text-[15px] font-bold text-accent">{t.year}</p>
                <p className="mt-0.5 text-[15px] leading-snug text-foreground">{t.text}</p>
              </Reveal>
            ))}
          </ol>
          <Reveal delay={0.9} className="mt-auto">
            <Sources sources={slide.sources} />
          </Reveal>
        </div>

        <div className="flex flex-col gap-4">
          <Reveal delay={0.3} from="right">
            <div className="rounded-3xl bg-accent p-6 text-white shadow-md">
              <OrsGlass />
              <p className="mt-3 font-serif text-[21px] italic leading-snug">“{slide.quote.text}”</p>
              <p className="mt-2 text-[13px] font-semibold uppercase tracking-wider text-white/70">
                — {slide.quote.source}
              </p>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-3">
            {slide.stats.map((s, i) => (
              <Reveal key={s.label} delay={0.55 + i * 0.12} from="scale">
                <div className="h-full rounded-2xl border border-border bg-surface p-4">
                  <p className="font-serif text-[25px] font-semibold leading-tight text-highlight">{s.value}</p>
                  <p className="mt-1 text-[12.5px] leading-snug text-foreground-muted">{s.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.85}>
            <p className="text-[15px] font-semibold leading-snug text-foreground">→ {slide.lesson}</p>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

/** Water + sugar + salt illustration */
function OrsGlass() {
  const isPrint = useIsPrint();
  return (
    <div className="flex items-center gap-3 text-[13px] font-semibold text-white/85">
      {['Water', 'Sugar', 'Salt'].map((x, i) => (
        <span key={x} className="flex items-center gap-3">
          <span className="rounded-full bg-white/15 px-3 py-1">{x}</span>
          {i < 2 && <span className="text-white/60">+</span>}
        </span>
      ))}
      <span className="text-white/60">=</span>
      <svg width="34" height="40" viewBox="0 0 34 40" fill="none" aria-label="glass of ORS">
        <path d="M3 3h28l-4 34H7L3 3Z" stroke="white" strokeWidth="2.5" strokeLinejoin="round" />
        <motion.path
          d="M6 16h22l-2.6 19H8.6L6 16Z"
          fill="rgb(255 255 255 / 0.55)"
          initial={isPrint ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
        />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stat + chart                                                        */
/* ------------------------------------------------------------------ */

export function StatChart({ slide }: { slide: StatChartSlide }) {
  const isPrint = useIsPrint();
  const last = slide.chart.data.length - 1;

  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1.45fr_1fr] gap-7">
        <Reveal delay={0.15}>
          <div className="rounded-3xl border border-border bg-surface p-5 shadow-sm">
            <p className="text-[13px] font-semibold text-foreground-muted">{slide.subtitle}</p>
            <BarChart
              width={640}
              height={300}
              data={slide.chart.data}
              margin={{ top: 28, right: 12, left: -8, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="rgb(var(--foreground-subtle))"
                fontSize={14}
                tickLine={false}
                axisLine={{ stroke: 'rgb(var(--border))' }}
              />
              <YAxis
                domain={[0, 4]}
                ticks={[0, 1, 2, 3, 4]}
                stroke="rgb(var(--foreground-subtle))"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `${v}M`}
              />
              <Bar
                dataKey="value"
                radius={[10, 10, 0, 0]}
                barSize={72}
                isAnimationActive={!isPrint}
                animationDuration={1100}
              >
                {slide.chart.data.map((_, i) => (
                  <Cell
                    key={i}
                    fill={
                      slide.chart.highlightLast && i >= last - 1
                        ? 'rgb(var(--accent))'
                        : 'rgb(var(--accent) / 0.35)'
                    }
                  />
                ))}
                <LabelList
                  dataKey="value"
                  position="top"
                  formatter={(v) => `${Number(v).toFixed(1)}M`}
                  style={{ fill: 'rgb(var(--foreground))', fontSize: 15, fontWeight: 700 }}
                />
              </Bar>
            </BarChart>
            <p className="mt-1 text-[11.5px] italic leading-snug text-foreground-subtle">{slide.chart.caption}</p>
          </div>
        </Reveal>

        <div className="flex flex-col gap-3">
          {slide.highlights.map((h, i) => (
            <Reveal key={h.label} delay={0.35 + i * 0.12} from="right">
              <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 py-3.5">
                <p className="w-[92px] shrink-0 font-serif text-[30px] font-semibold text-accent">{h.value}</p>
                <p className="text-[14px] leading-snug text-foreground-muted">{h.label}</p>
              </div>
            </Reveal>
          ))}
          <Reveal delay={0.8}>
            <p className="rounded-2xl bg-highlight/10 px-5 py-3.5 text-[14.5px] font-medium leading-snug text-foreground">
              {slide.insight}
            </p>
          </Reveal>
        </div>
      </div>
      <Reveal delay={0.9}>
        <Sources sources={slide.sources} className="mt-4" />
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Taxonomy (types of research)                                        */
/* ------------------------------------------------------------------ */

export function Taxonomy({ slide }: { slide: TaxonomySlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      {/* Equal cards: each stretches to the tallest, so every topic stays inside. */}
      <div className="grid grid-cols-4 items-stretch gap-4">
        {slide.groups.map((g, i) => (
          <Reveal key={g.title} delay={0.12 + i * 0.12} className="h-full">
            <article className="flex h-full flex-col rounded-3xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white">
                  <Icon name={g.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] text-foreground-subtle">{String.fromCharCode(65 + i)}</p>
                  {/* One line, even for "Purpose & Study Design". */}
                  <h3 className="whitespace-nowrap font-sans text-[17px] font-bold leading-tight tracking-tight">{g.title}</h3>
                </div>
              </div>
              <p className="mt-2 min-h-[2.5em] text-[13px] italic leading-snug text-foreground-subtle">{g.question}</p>
              <ul className="mt-2.5 space-y-1.5">
                {g.items.map((it) => (
                  <li key={it.name} className="rounded-xl bg-background/70 px-3 py-1.5">
                    <p className="text-[14.5px] font-semibold leading-tight">{it.name}</p>
                    {it.detail && <p className="text-[12.5px] leading-snug text-foreground-muted">{it.detail}</p>}
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.7}>
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-highlight/30! bg-highlight/5 px-5 py-3.5">
          <FiArrowRight className="mt-1 h-4 w-4 shrink-0 text-highlight" aria-hidden />
          <p className="text-[15px] leading-snug text-foreground">
            <strong>Important: </strong>
            {slide.note}
          </p>
        </div>
      </Reveal>
    </SlideFrame>
  );
}
