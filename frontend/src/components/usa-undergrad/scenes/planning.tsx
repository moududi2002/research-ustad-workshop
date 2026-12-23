// src/components/usa-undergrad/scenes/planning.tsx — requirements, fit, strategy, demos, deadlines
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { PiArrowSquareOutBold, PiCheckBold, PiMagnifyingGlassBold, PiLockSimpleFill } from 'react-icons/pi';
import type { UsaSlide } from '@/data/usa-undergrad/slides';
import { cn } from '@/lib/utils';
import { Draw, EASE, FlyingPlane, In, Stage, useStill } from '../kit';
import UsaIcon from '../UsaIcon';

type S<K extends UsaSlide['scene']> = { slide: Extract<UsaSlide, { scene: K }> };

/* ---------------- 07 · what universities look for ---------------- */
export function Eligible({ slide }: S<'eligible'>) {
  return (
    <Stage slide={slide}>
      <div className="absolute inset-x-16 top-[138px] grid grid-flow-col grid-cols-2 grid-rows-4 gap-x-14 gap-y-3">
        {slide.items.map((it, i) => (
          <In key={it.title} from="left" delay={0.2 + i * 0.13} className="flex h-[108px] items-center gap-6">
            <UsaIcon name={it.icon} className="h-[68px] w-[68px] shrink-0 text-[var(--u-blue)]" />
            <div>
              <p className="text-[28px] font-bold leading-tight">{it.title}</p>
              <p className="mt-1 text-[22px] text-[var(--u-mute)]">{it.text}</p>
            </div>
          </In>
        ))}
        <In from="pop" delay={1.3} className="flex h-[108px] items-center rounded-2xl bg-[#ffc145] px-7">
          <p className="text-[22px] font-semibold leading-snug text-[#1d3048]">{slide.closing}</p>
        </In>
      </div>
    </Stage>
  );
}

/* ---------------- 08 · fit radar ---------------- */
const C = 240;
const R = 172;
const corner = (i: number, r: number) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
};
const shape = (values: number[]) => values.map((v, i) => corner(i, (R * v) / 100).map((n) => n.toFixed(1)).join(',')).join(' ');

export function Fit({ slide }: S<'fit'>) {
  const still = useStill();
  const grow = (delay: number) =>
    still ? {} : { initial: { scale: 0, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { duration: 0.8, delay, ease: EASE } };
  return (
    <Stage slide={slide}>
      <In delay={0.15} className="absolute left-16 top-[104px]">
        <p className="text-[25px]">
          <span className="text-[var(--u-mute)]">{slide.statement[0]}</span>{' '}
          <span className="font-bold text-[var(--u-rust)]">{slide.statement[1]}</span>
        </p>
      </In>
      <ol className="absolute left-16 top-[172px] w-[600px]">
        {slide.fits.map((f, i) => (
          <li key={f.label}>
            <In from="left" delay={0.4 + i * 0.18} className="flex h-[90px] items-center gap-5">
              <span className="u-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--u-ink)] text-[22px] text-[var(--u-bg)]">
                {i + 1}
              </span>
              <div>
                <p className="text-[27px] font-bold leading-tight">{f.label}</p>
                <p className="mt-0.5 text-[22px] text-[var(--u-mute)]">{f.ask}</p>
              </div>
            </In>
          </li>
        ))}
      </ol>
      <div className="absolute right-[70px] top-[142px] w-[480px]">
        <svg width="480" height="430" viewBox="0 20 480 430" role="img" aria-label="Example: the right university fits on all five points, a famous one may fit on only one">
          {[1, 0.66, 0.33].map((k) => (
            <polygon key={k} points={shape([100 * k, 100 * k, 100 * k, 100 * k, 100 * k])} fill="none" stroke="var(--u-line)" strokeWidth="2" />
          ))}
          {slide.fits.map((f, i) => {
            const [x, y] = corner(i, R);
            const [bx, by] = corner(i, R + 27);
            return (
              <g key={f.label}>
                <line x1={C} y1={C} x2={x} y2={y} stroke="var(--u-line)" strokeWidth="2" />
                <circle cx={bx} cy={by} r="17" fill="var(--u-ink)" />
                <text x={bx} y={by + 6} textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--u-bg)">{i + 1}</text>
              </g>
            );
          })}
          <motion.g style={{ transformOrigin: `${C}px ${C}px` }} {...grow(1.9)}>
            <polygon points={shape(slide.fits.map((f) => f.right))} fill="#ffc145" fillOpacity="0.55" stroke="#ffc145" strokeWidth="4" strokeLinejoin="round" />
          </motion.g>
          <motion.g style={{ transformOrigin: `${C}px ${C}px` }} {...grow(1.3)}>
            <polygon points={shape(slide.fits.map((f) => f.famous))} fill="none" stroke="var(--u-rust)" strokeWidth="4" strokeDasharray="4 9" strokeLinecap="round" strokeLinejoin="round" />
          </motion.g>
        </svg>
        <div className="mt-1 flex justify-center gap-8 text-[19px] font-semibold">
          <span className="flex items-center gap-2.5"><span className="h-4 w-7 rounded bg-[#ffc145]" />The right one</span>
          <span className="flex items-center gap-2.5"><span className="w-7 border-t-4 border-dashed! border-[var(--u-rust)]!" />Only famous</span>
        </div>
      </div>
    </Stage>
  );
}

/* ---------------- 09 · reach / match / likely ---------------- */
const PATHS = ['M 90 560 C 320 540, 420 200, 640 192', 'M 90 560 C 320 550, 440 360, 640 352', 'M 90 560 C 320 556, 440 516, 640 512'];
const TIER = ['var(--u-rust)', 'var(--u-blue)', 'var(--u-green)'];

export function Strategy({ slide }: S<'strategy'>) {
  return (
    <Stage slide={slide}>
      <svg className="absolute inset-0" width="1280" height="720" aria-hidden>
        {PATHS.map((d, i) => (
          <Draw key={d} d={d} stroke={TIER[i]} strokeWidth={5} strokeLinecap="round" delay={0.4 + i * 0.5} duration={1.2} />
        ))}
        <circle cx="90" cy="560" r="13" fill="var(--u-ink)" />
      </svg>
      <In delay={0.2} className="absolute left-[64px] top-[584px]">
        <p className="text-[21px] font-bold">You</p>
      </In>
      {slide.tiers.map((t, i) => (
        <div key={t.name}>
          <div style={{ color: TIER[i] }}>
            <FlyingPlane d={PATHS[i]} size={46} delay={0.4 + i * 0.5} duration={1.2} />
          </div>
          <In from="left" delay={1.3 + i * 0.5} className="absolute left-[700px] w-[510px]" style={{ top: [150, 310, 470][i] }}>
            <p className="u-display text-[34px]" style={{ color: TIER[i] }}>{t.name}</p>
            <p className="mt-1 text-[23px] leading-snug text-[var(--u-mute)]">{t.text}</p>
          </In>
        </div>
      ))}
      <In from="pop" delay={2.8} className="absolute left-16 top-[136px]">
        <p className="rounded-2xl bg-[#ffc145] px-6 py-3 text-[24px] font-bold text-[#1d3048]">{slide.closing}</p>
      </In>
    </Stage>
  );
}

/* ---------------- live demos ---------------- */
export function Demo({ slide }: S<'demo'>) {
  const still = useStill();
  const text = slide.typed;
  const [done, setDone] = useState<Set<number>>(new Set());
  const toggle = (i: number) =>
    setDone((p) => {
      const n = new Set(p);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  return (
    <Stage slide={slide} tag="Live demo">
      <In delay={0.15} className="absolute left-16 top-[128px] w-[748px]">
        <div className="overflow-hidden rounded-2xl bg-[var(--u-card)] shadow-[0_18px_44px_-22px_rgba(29,48,72,0.5)]">
          <div className="flex h-[54px] items-center gap-2.5 bg-[var(--u-navy)] px-5">
            {['#f3c8bb', '#ffc145', '#7fd6b1'].map((c) => <span key={c} className="h-3.5 w-3.5 rounded-full" style={{ background: c }} />)}
            <span className="ml-3 flex h-9 flex-1 items-center gap-2 rounded-lg bg-white/15 px-4 text-[17px] text-white">
              <PiLockSimpleFill className="h-4 w-4 shrink-0" aria-hidden /> {slide.url}
            </span>
          </div>
          <div className="px-7 pb-5 pt-5">
            <div className="flex h-[56px] items-center gap-3 rounded-full border-[3px] border-[var(--u-ink)]! px-5 text-[22px] font-semibold">
              <PiMagnifyingGlassBold className="h-6 w-6 shrink-0" aria-hidden />
              <span aria-label={text}>
                {still
                  ? text
                  : text.split('').map((ch, i) => (
                      <motion.span key={i} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.01, delay: 0.7 + i * 0.045 }}>
                        {ch}
                      </motion.span>
                    ))}
              </span>
              {!still && <span className="usa-caret -ml-2 h-7 w-[3px] bg-[var(--u-rust)]" aria-hidden />}
            </div>
            <ol className="mt-3">
              {slide.steps.map((s, i) => {
                const on = done.has(i);
                return (
                  <li key={s}>
                    <In delay={0.5 + i * 0.1}>
                      <button type="button" onClick={() => toggle(i)} aria-pressed={on} className="flex h-[54px] w-full items-center gap-4 rounded-lg px-1 text-left">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] text-[18px] font-bold transition-colors"
                          style={{ borderColor: on ? '#1f7a57' : 'var(--u-line)', background: on ? '#1f7a57' : 'transparent', color: on ? '#fff' : 'var(--u-ink)' }}
                        >
                          {on ? <PiCheckBold className="h-5 w-5" aria-hidden /> : i + 1}
                        </span>
                        <span className={cn('text-[23px]', on ? 'text-[var(--u-mute)]' : 'font-semibold')}>{s}</span>
                      </button>
                    </In>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </In>

      <div className="absolute right-16 top-[136px] w-[344px]">
        <In from="right" delay={0.5}>
          <p className="u-display text-[28px]">{slide.toolsTitle}</p>
        </In>
        <ul className="mt-5 space-y-4">
          {slide.tools.map((t, i) => (
            <li key={t.name}>
              <In from="right" delay={0.7 + i * 0.15}>
                {t.url ? (
                  <a href={t.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[92px] items-center justify-between gap-3 rounded-2xl bg-[#1d3048] px-6 py-4 text-[22px] font-bold leading-snug text-white transition-transform hover:-translate-y-0.5">
                    {t.name}
                    <PiArrowSquareOutBold className="h-7 w-7 shrink-0 text-[#ffc145]" aria-hidden />
                  </a>
                ) : (
                  <p className="flex min-h-[92px] items-center rounded-2xl bg-[var(--u-soft)] px-6 py-4 text-[22px] font-bold leading-snug">{t.name}</p>
                )}
              </In>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  );
}

/* ---------------- 12 · deadlines ---------------- */
export function Deadlines({ slide }: S<'deadlines'>) {
  const still = useStill();
  return (
    <Stage slide={slide}>
      <div className="absolute inset-x-16 top-[122px] rounded-3xl bg-[var(--u-navy)] px-3 py-2">
        {slide.plans.map((p, i) => (
          <motion.div
            key={p.code}
            className="flex h-[70px] items-center border-b border-white/10! px-5 text-white last:border-b-0"
            style={{ transformOrigin: 'top' }}
            initial={still ? false : { rotateX: -90, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.2 + i * 0.2, ease: EASE }}
          >
            <span className="u-display w-[92px] text-[32px] text-[#ffc145]">{p.code}</span>
            <span className="w-[240px] text-[24px] font-bold">{p.name}</span>
            <span className="flex-1 text-[21px] text-[#c0cfdf]">{p.text}</span>
            <span className="w-[190px] text-right text-[21px] font-semibold text-[#f3c8bb]">{p.when}</span>
          </motion.div>
        ))}
      </div>
      <In delay={1.1} className="absolute left-16 top-[440px]">
        <p className="u-display text-[26px]">Your application timeline</p>
      </In>
      <svg className="absolute inset-0" width="1280" height="720" style={{ pointerEvents: 'none' }} aria-hidden>
        <Draw d="M 80 510 H 1200" stroke="var(--u-rust)" strokeWidth={4} strokeLinecap="round" delay={1.2} duration={1.2} />
      </svg>
      {slide.timeline.map((t, i) => (
        <div key={t} className="absolute top-[494px]" style={{ left: 64 + i * 236, width: 210 }}>
          <In from="pop" delay={1.3 + i * 0.24}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--u-rust)] text-[17px] font-bold text-[var(--u-bg)]">{i + 1}</span>
            <p className="mt-2 text-[20px] font-semibold leading-tight">{t}</p>
          </In>
        </div>
      ))}
      <In delay={2.6} className="absolute inset-x-16 top-[606px]">
        <p className="text-[20px] text-[var(--u-mute)]">{slide.closing}</p>
      </In>
    </Stage>
  );
}
