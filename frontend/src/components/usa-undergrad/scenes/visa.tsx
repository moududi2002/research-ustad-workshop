// src/components/usa-undergrad/scenes/visa.tsx — F-1 visa slides and the final roadmap
'use client';

import { useState } from 'react';
import { PiCheckBold } from 'react-icons/pi';
import type { UsaSlide } from '@/data/usa-undergrad/slides';
import { cn } from '@/lib/utils';
import { Draw, FlyingPlane, In, Stage, Takeaway } from '../kit';
import UsaIcon from '../UsaIcon';

type S<K extends UsaSlide['scene']> = { slide: Extract<UsaSlide, { scene: K }> };

/* ---------------- an open passport ---------------- */
export function Visa({ slide }: S<'visa'>) {
  const pages = [slide.steps.slice(0, 4), slide.steps.slice(4)];
  return (
    <Stage slide={slide}>
      <In delay={0.1} className="absolute inset-x-16 top-[124px]">
        <div className="grid h-[500px] grid-cols-2 rounded-[28px] bg-[#1d3048] p-3.5 ring-1 ring-white/20">
          {pages.map((steps, p) => (
            <ol
              key={p}
              className={cn('relative bg-[#eef4fa] px-9 py-5 text-[#1d3048]', p === 0 ? 'rounded-l-[18px] border-r-2 border-dashed! border-[#bccfe2]!' : 'rounded-r-[18px]')}
            >
              {steps.map((s, i) => {
                const n = p * 4 + i;
                return (
                  <li key={s.name}>
                    <In from="left" delay={0.4 + n * 0.3} className="flex h-[108px] items-center gap-5">
                      <UsaIcon name={s.icon} className="h-[60px] w-[60px] shrink-0 text-[#2b5d8f]" />
                      <div>
                        <p className="text-[18px] font-bold text-[#a84a35]">Step {n + 1}</p>
                        <p className="text-[25px] font-bold leading-tight">{s.name}</p>
                      </div>
                    </In>
                  </li>
                );
              })}
              {p === 1 && (
                <In from="stamp" delay={2.8} className="absolute bottom-6 right-9">
                  <p className="u-display flex h-[104px] w-[190px] -rotate-6 items-center justify-center rounded-2xl border-[6px] border-[#1f7a57]! text-[46px] text-[#1f7a57]">
                    F-1
                  </p>
                </In>
              )}
            </ol>
          ))}
        </div>
      </In>
    </Stage>
  );
}

/* ---------------- I-20 / SEVIS / DS-160 ---------------- */
export function VisaTerms({ slide }: S<'visaterms'>) {
  const look = [
    { bg: '#1d3048', ink: '#fff', code: '#ffc145' },
    { bg: '#ffc145', ink: '#1d3048', code: '#1d3048' },
    { bg: '#f3c8bb', ink: '#1d3048', code: '#1d3048' },
  ];
  return (
    <Stage slide={slide}>
      <div className="absolute inset-x-16 top-[142px] space-y-5">
        {slide.terms.map((t, i) => (
          <In key={t.code} from="left" delay={0.2 + i * 0.5}>
            <div className="flex h-[142px] items-center rounded-3xl px-10" style={{ background: look[i].bg, color: look[i].ink }}>
              <p className="u-display w-[330px] shrink-0 text-[76px] font-extrabold! leading-none" style={{ color: look[i].code }}>{t.code}</p>
              <div>
                <p className="text-[28px] font-bold leading-tight">{t.name}</p>
                <p className="mt-2 text-[22px]">{t.from}</p>
              </div>
            </div>
          </In>
        ))}
      </div>
    </Stage>
  );
}

/* ---------------- interview ---------------- */
export function Interview({ slide }: S<'interview'>) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <Stage slide={slide}>
      <div className="absolute left-16 top-[176px] space-y-5">
        {slide.mottos.map((m, i) => (
          <In key={m} from="left" delay={0.2 + i * 0.45}>
            <p className="u-display text-[50px] leading-none" style={{ color: ['var(--u-ink)', 'var(--u-blue)', 'var(--u-rust)'][i] }}>{m}</p>
          </In>
        ))}
      </div>
      <In delay={1.6} className="absolute left-16 top-[414px] w-[360px]">
        <p className="text-[22px] leading-snug text-[var(--u-mute)]">Practise answering these in your own words, in two or three sentences.</p>
      </In>
      <ul className="absolute right-16 top-[136px] w-[660px] space-y-3.5">
        {slide.questions.map((q, i) => {
          const on = picked === i;
          return (
            <li key={q}>
              <In from="right" delay={0.6 + i * 0.25}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(on ? null : i)}
                  className={cn(
                    'flex h-[86px] w-full items-center rounded-3xl rounded-bl-md px-8 text-left text-[24px] font-semibold leading-tight transition-all duration-300',
                    on ? 'scale-[1.04] bg-[#ffc145] text-[#1d3048]' : 'bg-[var(--u-card)]',
                    picked !== null && !on && 'opacity-45',
                  )}
                >
                  {q}
                </button>
              </In>
            </li>
          );
        })}
      </ul>
    </Stage>
  );
}

/* ---------------- visa checklist ---------------- */
export function Checklist({ slide }: S<'checklist'>) {
  return (
    <Stage slide={slide}>
      <ul className="absolute inset-x-16 top-[140px] grid grid-flow-col grid-cols-2 grid-rows-4 gap-x-12 gap-y-4">
        {slide.items.map((it, i) => (
          <li key={it}>
            <In from="left" delay={0.2 + i * 0.22} className="flex h-[82px] items-center gap-5 rounded-2xl bg-[var(--u-card)] px-6">
              <In from="stamp" delay={0.5 + i * 0.22} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1f7a57] text-white">
                <PiCheckBold className="h-7 w-7" aria-hidden />
              </In>
              <span className="text-[26px] font-semibold leading-tight">{it}</span>
            </In>
          </li>
        ))}
      </ul>
      <Takeaway delay={2.2} className="absolute left-16 top-[552px] w-[1080px]">{slide.closing}</Takeaway>
    </Stage>
  );
}

/* ---------------- take-off: six steps ---------------- */
const CLIMB = 'M 40 545 C 380 500, 760 340, 1160 150';
const POINTS = [{ x: 86, y: 538 }, { x: 288, y: 495 }, { x: 490, y: 436 }, { x: 692, y: 363 }, { x: 894, y: 280 }, { x: 1080, y: 191 }];

export function Climb({ slide }: S<'climb'>) {
  return (
    <Stage slide={slide} tone="night">
      <svg className="absolute inset-0" width="1280" height="720" aria-hidden>
        <Draw d={CLIMB} stroke="#f3c8bb" strokeWidth={5} strokeLinecap="round" delay={0.3} duration={2.6} />
      </svg>
      <FlyingPlane d={CLIMB} size={58} delay={0.3} duration={2.6} className="text-[#ffc145]" />
      {slide.steps.map((s, i) => (
        <div key={s.name} className="absolute" style={{ left: POINTS[i].x - 22, top: POINTS[i].y - 22, width: 192 }}>
          <In from="pop" delay={0.5 + i * 0.4}>
            <span className="u-display flex h-11 w-11 items-center justify-center rounded-full bg-[#ffc145] text-[22px] text-[#1d3048]">{i + 1}</span>
            <p className="mt-2 text-[22px] font-bold leading-tight">{s.name}</p>
            <p className="mt-1 text-[18px] leading-snug text-[var(--u-mute)]">{s.text}</p>
          </In>
        </div>
      ))}
    </Stage>
  );
}
