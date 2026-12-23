// src/components/usa-undergrad/scenes/applying.tsx — suitcase, Common App, essay, documents, decisions
'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PiCheckBold } from 'react-icons/pi';
import type { UsaSlide } from '@/data/usa-undergrad/slides';
import { useDeckMode } from '@/components/fc-batch01/slides/primitives/DeckMode';
import { cn } from '@/lib/utils';
import { Draw, EASE, In, Stage, Takeaway, useStill } from '../kit';
import UsaIcon from '../UsaIcon';

type S<K extends UsaSlide['scene']> = { slide: Extract<UsaSlide, { scene: K }> };

/* ---------------- packing the application ---------------- */
export function Suitcase({ slide }: S<'suitcase'>) {
  return (
    <Stage slide={slide}>
      <div className="absolute left-1/2 top-[116px] h-[44px] w-[210px] -translate-x-1/2 rounded-t-[22px] border-[10px] border-b-0! border-[var(--u-navy)]!" />
      <div className="absolute inset-x-16 top-[152px] rounded-[36px] bg-[var(--u-navy)] p-6">
        <div className="grid grid-cols-4 gap-4">
          {slide.items.map((it, i) => (
            <In key={it.title} from="pop" delay={0.3 + i * 0.22}>
              <div className="flex h-[176px] flex-col justify-between rounded-2xl bg-white p-5 text-[#1d3048]">
                <UsaIcon name={it.icon} className="h-[58px] w-[58px] text-[#a84a35]" />
                <p className="text-[22px] font-bold leading-tight">
                  {it.title}
                  {it.text && <span className="block text-[18px] font-medium text-[#4a6079]">{it.text}</span>}
                </p>
              </div>
            </In>
          ))}
        </div>
      </div>
      <Takeaway delay={2.3} className="absolute inset-x-16 top-[594px]">{slide.closing}</Takeaway>
    </Stage>
  );
}

/* ---------------- Common App ---------------- */
export function CommonApp({ slide }: S<'commonapp'>) {
  const { mode } = useDeckMode();
  const still = useStill();
  const [at, setAt] = useState(0);
  const step = slide.steps[at];

  return (
    <Stage slide={slide} tag="Live demo">
      <div className="absolute inset-x-16 top-[126px] flex h-[448px] overflow-hidden rounded-3xl bg-[var(--u-card)]">
        <ol className={cn('bg-[var(--u-navy)] py-3', mode === 'print' ? 'grid w-full grid-cols-2 content-center gap-x-4 px-6' : 'w-[500px] shrink-0')}>
          {slide.steps.map((s, i) => {
            const on = mode !== 'print' && i === at;
            return (
              <li key={s.name}>
                <In from="left" delay={0.2 + i * 0.1}>
                  <button
                    type="button"
                    onClick={() => setAt(i)}
                    aria-current={on ? 'step' : undefined}
                    className={cn('flex w-full items-center gap-4 px-6 text-left text-[21px] text-white transition-colors', mode === 'print' ? 'h-[96px]' : 'h-[52px]', on ? 'bg-[#ffc145] text-[#1d3048]!' : 'hover:bg-white/10')}
                  >
                    <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-[17px] font-bold', on ? 'border-[#1d3048]!' : i < at ? 'border-[#7fd6b1]! text-[#7fd6b1]' : 'border-white/50!')}>
                      {i < at && mode !== 'print' ? <PiCheckBold className="h-4 w-4" aria-hidden /> : i + 1}
                    </span>
                    <span className="font-semibold">
                      {s.name}
                      {mode === 'print' && <span className="block text-[17px] font-normal text-[#c0cfdf]">{s.text}</span>}
                    </span>
                  </button>
                </In>
              </li>
            );
          })}
        </ol>
        {mode !== 'print' && (
          <div className="relative flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={at}
                className="absolute inset-0 flex flex-col justify-center px-14"
                initial={still ? false : { opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={still ? undefined : { opacity: 0, x: -40 }}
                transition={{ duration: 0.25, ease: EASE }}
              >
                <p className="u-display text-[120px] font-extrabold! leading-none text-[var(--u-soft)]">{at + 1}</p>
                <p className="u-display mt-2 text-[40px] leading-tight">{step.name}</p>
                <p className="mt-4 text-[26px] leading-snug text-[var(--u-mute)]">{step.text}</p>
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-x-14 bottom-9 flex gap-1.5" aria-hidden>
              {slide.steps.map((s, i) => (
                <span key={s.name} className="h-2 flex-1 rounded-full transition-colors duration-300" style={{ background: i <= at ? 'var(--u-rust)' : 'var(--u-soft)' }} />
              ))}
            </div>
          </div>
        )}
      </div>
      <Takeaway delay={1.2} className="absolute inset-x-16 top-[590px] [&_p]:text-[22px]">{slide.closing}</Takeaway>
    </Stage>
  );
}

/* ---------------- essay ---------------- */
export function Essay({ slide }: S<'essay'>) {
  const still = useStill();
  const sweep = (delay: number) => (still ? {} : { initial: { scaleX: 0 }, animate: { scaleX: 1 }, transition: { duration: 0.45, delay, ease: EASE } });
  return (
    <Stage slide={slide}>
      <In delay={0.15} className="absolute left-16 top-[134px] w-[570px] -rotate-1">
        <div className="h-[430px] rounded-sm bg-white px-11 pt-8 text-[#1d3048] shadow-[0_24px_50px_-26px_rgba(29,48,72,0.6)]">
          <p className="u-display text-[28px]">A strong personal essay should</p>
          <ul className="mt-5">
            {slide.should.map((s, i) => (
              <li key={s} className="flex h-[62px] items-center border-b border-[#cfdceb]!">
                <span className="relative text-[27px] font-semibold">
                  <motion.span
                    aria-hidden
                    className="absolute -inset-x-2 bottom-0 top-[14px] origin-left bg-[#ffc145]/70"
                    {...sweep(0.7 + i * 0.35)}
                  />
                  <span className="relative">{s}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </In>
      <div className="absolute right-16 top-[150px] w-[500px]">
        <In from="right" delay={1.8}>
          <p className="u-display text-[28px] text-[var(--u-rust)]">Avoid these common mistakes</p>
        </In>
        <ul className="mt-5">
          {slide.avoid.map((s, i) => (
            <li key={s}>
              <In from="right" delay={2 + i * 0.2} className="flex h-[66px] items-center">
                <span className="relative text-[25px] font-medium text-[var(--u-mute)]">
                  {s}
                  <motion.span aria-hidden className="absolute -inset-x-1.5 top-[54%] h-[3px] origin-left rounded-full bg-[var(--u-rust)]" {...sweep(2.5 + i * 0.25)} />
                </span>
              </In>
            </li>
          ))}
        </ul>
      </div>
      <Takeaway delay={3.6} className="absolute inset-x-16 top-[592px]">{slide.closing}</Takeaway>
    </Stage>
  );
}

/* ---------------- documents ---------------- */
export function Folders({ slide }: S<'folders'>) {
  const look = [
    { tab: '#2b5d8f', bg: '#2b5d8f', ink: '#fff' },
    { tab: '#f3c8bb', bg: '#f3c8bb', ink: '#1d3048' },
  ];
  return (
    <Stage slide={slide}>
      <div className="absolute inset-x-16 top-[136px] grid grid-cols-2 gap-10">
        {slide.folders.map((f, i) => (
          <In key={f.name} delay={0.2 + i * 0.5}>
            <div className="w-fit whitespace-nowrap rounded-t-2xl px-8 pb-2 pt-3.5" style={{ background: look[i].tab, color: look[i].ink }}>
              <p className="u-display text-[27px]">{f.name}</p>
            </div>
            <div className="h-[374px] rounded-3xl rounded-tl-none p-6" style={{ background: look[i].bg }}>
              <ul className="h-full rounded-xl bg-white px-7 py-3 text-[#1d3048]">
                {f.items.map((it, k) => (
                  <li key={it} className="border-b border-[#dfeaf6]! last:border-b-0">
                    <In from="left" delay={0.6 + i * 0.5 + k * 0.15} className="flex h-[75px] items-center gap-4 text-[23px] font-semibold leading-tight">
                      <In from="pop" delay={0.9 + i * 0.5 + k * 0.15} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1f7a57] text-white">
                        <PiCheckBold className="h-5 w-5" aria-hidden />
                      </In>
                      {it}
                    </In>
                  </li>
                ))}
              </ul>
            </div>
          </In>
        ))}
      </div>
      <Takeaway delay={2} className="absolute inset-x-16 top-[590px]">{slide.closing}</Takeaway>
    </Stage>
  );
}

/* ---------------- after you apply ---------------- */
const STAMP = { go: 'var(--u-green)', wait: 'var(--u-blue)', stop: 'var(--u-rust)' } as const;
const TILT = [-5, 3, -3, 5];

export function Decision({ slide }: S<'decision'>) {
  return (
    <Stage slide={slide}>
      <svg className="absolute inset-0" width="1280" height="720" style={{ pointerEvents: 'none' }} aria-hidden>
        <Draw d="M 84 168 H 1130" stroke="var(--u-ink)" strokeWidth={4} strokeLinecap="round" delay={0.2} duration={1.6} />
      </svg>
      {slide.steps.map((s, i) => (
        <div key={s} className="absolute top-[146px]" style={{ left: 64 + i * 196, width: 176 }}>
          <In from="pop" delay={0.3 + i * 0.25}>
            <span className="u-display flex h-11 w-11 items-center justify-center rounded-full bg-[var(--u-ink)] text-[21px] text-[var(--u-bg)]">{i + 1}</span>
            <p className="mt-3 text-[22px] font-semibold leading-tight">{s}</p>
          </In>
        </div>
      ))}
      <In delay={1.9} className="absolute left-16 top-[310px]">
        <p className="u-display text-[28px]">Possible decisions</p>
      </In>
      <div className="absolute inset-x-16 top-[372px] grid grid-cols-4 gap-8">
        {slide.stamps.map((s, i) => (
          <In key={s.name} from="stamp" delay={2.1 + i * 0.35} className="text-center">
            <p
              className="u-display mx-auto flex h-[104px] w-[252px] items-center justify-center rounded-2xl border-[6px] text-[38px]"
              style={{ color: STAMP[s.tone], borderColor: STAMP[s.tone], transform: `rotate(${TILT[i]}deg)` }}
            >
              {s.name}
            </p>
            <p className="mt-5 text-[21px] text-[var(--u-mute)]">{s.text}</p>
          </In>
        ))}
      </div>
      <Takeaway delay={3.6} className="absolute inset-x-16 top-[584px] [&_p]:text-[22px]">{slide.closing}</Takeaway>
    </Stage>
  );
}
