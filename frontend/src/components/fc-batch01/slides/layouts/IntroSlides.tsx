// src/components/fc-batch01/slides/layouts/IntroSlides.tsx
'use client';

import Image from 'next/image';
import { FiCalendar, FiClock, FiMic } from 'react-icons/fi';
import type {
  CoverSlide,
  FcSpeaker,
  OutcomesSlide,
  SectionSlide,
  SpeakersSlide,
} from '@/data/fc-batch01/types';
import SlideFrame from '../primitives/SlideFrame';
import Reveal from '../primitives/Reveal';
import Icon from '../primitives/Icon';
import { Illustration } from '../primitives/Illustrations';

/* ------------------------------------------------------------------ */
/* Cover                                                               */
/* ------------------------------------------------------------------ */

export function Cover({ slide }: { slide: CoverSlide }) {
  if (slide.layout === 'shelf') return <ShelfCover slide={slide} />;

  return (
    <SlideFrame bare className="bg-gradient-to-br from-stone-900 via-teal-950 to-stone-900">
      <Image
        src={slide.background}
        alt=""
        fill
        priority
        sizes="1280px"
        className="object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/75 to-black/40"
      />

      <div className="relative z-10 flex h-full flex-col justify-between px-20 py-16 text-white">
        <Reveal from="left">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-white/20! bg-white/10 backdrop-blur-sm">
              <Image src="/RU_logo.png" alt="Research Ustad" width={40} height={40} className="object-contain" />
            </span>
            <div className="leading-tight">
              <p className="text-[15px] font-semibold">{slide.course}</p>
              <p className="text-[13px] text-white/70">{slide.batch}</p>
            </div>
          </div>
        </Reveal>

        <div className="max-w-[860px]">
          <Reveal delay={0.1}>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/40! bg-teal-300/10 px-4 py-1.5 text-[13px] font-semibold uppercase tracking-[0.2em] text-teal-200">
              {slide.session}
            </span>
          </Reveal>
          <Reveal delay={0.2}>
            <h1 className="mt-6 font-serif text-[62px] font-medium leading-[1.06] tracking-tight">
              {slide.title}
            </h1>
          </Reveal>
          <Reveal delay={0.35}>
            <p className="mt-6 max-w-[720px] border-l-2 border-teal-300/70! pl-5 text-[19px] italic leading-relaxed text-white/80">
              “{slide.subtitle}”
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.5}>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-[15px] text-white/85">
            <span className="inline-flex items-center gap-2">
              <FiMic className="h-4 w-4 text-teal-200" aria-hidden />
              {slide.speakers.join('  ·  ')}
            </span>
            <span className="inline-flex items-center gap-2">
              <FiCalendar className="h-4 w-4 text-teal-200" aria-hidden />
              {slide.date}
            </span>
            <span className="inline-flex items-center gap-2">
              <FiClock className="h-4 w-4 text-teal-200" aria-hidden />
              {slide.time}
            </span>
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

/** Cover with the text on the left and a picture that stays clear on the right. */
function ShelfCover({ slide }: { slide: CoverSlide }) {
  return (
    <SlideFrame bare className="bg-stone-900">
      <Image src={slide.background} alt="" fill priority sizes="1280px" className="object-cover" />

      <div className="relative z-10 flex h-full w-[570px] flex-col justify-between py-12 pl-16 text-white">
        <Reveal from="left">
          <div className="flex items-center gap-3.5">
            <span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-white">
              <Image src="/RU_logo.png" alt="Research Ustad" width={36} height={36} className="object-contain" />
            </span>
            <div className="leading-snug">
              <p className="text-[16px] font-semibold">{slide.course}</p>
              <p className="text-[14px] text-teal-200">
                {slide.batch}, {slide.session.split(' · ')[0]}
              </p>
            </div>
          </div>
        </Reveal>

        <div>
          <Reveal delay={0.1}>
            <h1 className="max-w-[490px] text-balance font-serif text-[47px] font-medium leading-[1.14] tracking-[-0.02em]">
              {slide.title}
            </h1>
          </Reveal>
          <Reveal delay={0.25}>
            <p className="mt-5 max-w-[410px] font-serif text-[18px] italic leading-[1.55] text-white/80">
              {slide.subtitle}
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.4}>
          <div className="flex gap-9">
            {slide.speakers.map((name, i) => (
              <CoverFact key={name} main={name} detail={slide.speakerRoles?.[i]} />
            ))}
          </div>
          <div className="mt-4">
            <CoverFact main={slide.date} detail={slide.time} />
          </div>
        </Reveal>
      </div>
    </SlideFrame>
  );
}

function CoverFact({ main, detail }: { main: string; detail?: string }) {
  return (
    <div className="leading-normal">
      <p className="text-[17px] font-semibold">{main}</p>
      {detail && <p className="text-[14px] text-teal-200">{detail}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Speakers                                                            */
/* ------------------------------------------------------------------ */

export function Speakers({ slide }: { slide: SpeakersSlide }) {
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid h-full grid-cols-2 gap-6">
        {slide.speakers.map((sp, i) => (
          <Reveal key={sp.name} delay={0.15 + i * 0.15} className="h-full">
            <SpeakerCard speaker={sp} />
          </Reveal>
        ))}
      </div>
    </SlideFrame>
  );
}

function SpeakerCard({ speaker }: { speaker: FcSpeaker }) {
  const initials = speaker.name
    .replace(/^Dr\.\s*/, '')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
  const isKeynote = speaker.role === 'Keynote Speaker';

  return (
    <article className="flex h-full flex-col rounded-3xl border border-border bg-surface px-6 py-5 shadow-sm">
      <div className="flex items-start gap-5">
        <div className="relative h-[118px] w-[98px] shrink-0 overflow-hidden rounded-2xl border border-border bg-accent-soft">
          {speaker.image ? (
            <Image
              src={speaker.image}
              alt={speaker.name}
              fill
              sizes="98px"
              className="object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-serif text-[40px] font-semibold text-accent">
              {initials}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <span
            className={
              isKeynote
                ? 'inline-flex rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white'
                : 'inline-flex rounded-full bg-highlight/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-highlight'
            }
          >
            {speaker.role}
          </span>
          <h3 className="mt-3 font-serif text-[27px] font-semibold leading-tight">
            {speaker.name}
          </h3>
          <ul className="mt-2 space-y-0.5 text-[14px] leading-snug text-foreground-muted">
            {speaker.designations.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {speaker.highlights.map((h, i, arr) => (
          <div
            key={h.label}
            className={
              i === arr.length - 1 && arr.length % 2 === 1
                ? 'col-span-2 rounded-xl border border-accent/25! bg-accent-soft/50 px-4 py-2'
                : 'rounded-xl border border-border bg-background/60 px-4 py-2'
            }
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
              {h.label}
            </p>
            <p className="mt-0.5 text-[15.5px] font-bold leading-snug text-foreground">{h.value}</p>
            {h.detail && (
              <p className="mt-0.5 text-[12px] leading-snug text-foreground-subtle">{h.detail}</p>
            )}
          </div>
        ))}
      </div>

      {speaker.focus && (
        <div className="mt-auto pt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
            Research focus
          </p>
          <div className="flex flex-wrap gap-2">
            {speaker.focus.map((f) => (
              <span
                key={f}
                className="rounded-full border border-accent/25! bg-accent-soft px-3 py-1 text-[12.5px] font-medium text-accent"
              >
                {f}
              </span>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Learning outcomes                                                   */
/* ------------------------------------------------------------------ */

export function Outcomes({ slide }: { slide: OutcomesSlide }) {
  return (
    <SlideFrame
      eyebrow={slide.eyebrow}
      title={slide.title}
      aside={
        <Reveal delay={0.1} from="right">
          <p className="max-w-[260px] pb-1 text-right text-[14px] leading-relaxed text-foreground-subtle">
            {slide.intro}
          </p>
        </Reveal>
      }
    >
      <div className="grid grid-cols-3 gap-3.5">
        {slide.outcomes.map((o, i) => (
          <Reveal key={o.title} delay={0.12 + i * 0.05}>
            <div className="group flex h-[128px] items-start gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm transition-colors hover:border-accent/50!">
              <div className="flex flex-col items-center gap-2">
                <span className="font-mono text-[12px] font-semibold text-foreground-subtle">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Icon name={o.icon} className="h-5 w-5" />
                </span>
              </div>
              <div className="min-w-0 pt-0.5">
                <h3 className="font-sans text-[16px] font-bold leading-snug text-foreground">
                  {o.title}
                </h3>
                <p className="mt-1.5 text-[14.5px] leading-snug text-foreground-muted">{o.detail}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.7}>
        <p className="mt-6 text-center text-[13px] font-medium uppercase tracking-[0.18em] text-highlight">
          {slide.footer}
        </p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Section divider                                                     */
/* ------------------------------------------------------------------ */

export function Section({ slide }: { slide: SectionSlide }) {
  return (
    <SlideFrame bare>
      <div className="absolute inset-0 bg-gradient-to-br from-accent-soft via-background to-background" />
      <div className="relative z-10 grid h-full grid-cols-[1fr_400px] items-center gap-10 px-20">
        <div>
          <Reveal from="left">
            <p className="font-mono text-[15px] font-semibold uppercase tracking-[0.3em] text-accent">
              {slide.part}
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="mt-5 font-serif text-[76px] font-medium leading-[1.02] tracking-tight">
              {slide.title}
            </h2>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-5 max-w-[600px] text-[20px] leading-relaxed text-foreground-muted">
              {slide.subtitle}
            </p>
          </Reveal>
          <ol className="mt-10 flex flex-wrap gap-3">
            {slide.topics.map((t, i) => (
              <Reveal as="li" key={t} delay={0.35 + i * 0.1}>
                <span className="inline-flex items-center gap-3 rounded-full border border-border bg-surface px-4 py-2 text-[15px] font-medium shadow-sm">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">
                    {i + 1}
                  </span>
                  {t}
                </span>
              </Reveal>
            ))}
          </ol>
        </div>
        <div className="flex justify-center">
          <Illustration kind={slide.illustration} size={380} />
        </div>
      </div>
    </SlideFrame>
  );
}
