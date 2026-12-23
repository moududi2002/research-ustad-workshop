// src/components/usa-undergrad/scenes/money.tsx — scholarships and real cost
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { PiArrowCounterClockwiseBold, PiMinusBold, PiPlusBold } from 'react-icons/pi';
import type { UsaSlide } from '@/data/usa-undergrad/slides';
import { EASE, In, Stage, Takeaway, usd, useCount, useStill } from '../kit';
import UsaIcon from '../UsaIcon';

type S<K extends UsaSlide['scene']> = { slide: Extract<UsaSlide, { scene: K }> };

const WAY = [
  { bg: '#ffc145', ink: '#1d3048' },
  { bg: '#1d3048', ink: '#ffffff' },
  { bg: '#f3c8bb', ink: '#1d3048' },
];

export function Funding({ slide }: S<'funding'>) {
  return (
    <Stage slide={slide}>
      <div className="absolute inset-x-16 top-[132px] grid grid-cols-3 gap-7">
        {slide.ways.map((w, i) => (
          <In key={w.name} delay={0.2 + i * 0.35} className="flex h-[424px] flex-col overflow-hidden rounded-3xl bg-[var(--u-card)]">
            <div className="relative h-[178px] px-7 pt-6" style={{ background: WAY[i].bg, color: WAY[i].ink }}>
              <p className="u-display max-w-[220px] text-[32px] leading-[1.05]">{w.name}</p>
              <p className="absolute bottom-5 left-7 text-[20px] font-medium">{w.ask}</p>
              <UsaIcon name={w.icon} className="absolute right-5 top-5 h-[84px] w-[84px]" />
            </div>
            <ul className="flex-1 space-y-4 px-7 pt-7">
              {w.points.map((p, k) => (
                <li key={p}>
                  <In from="left" delay={0.6 + i * 0.35 + k * 0.1} className="flex gap-3.5 text-[23px] font-semibold leading-snug">
                    <span className="mt-[11px] h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--u-rust)]" />
                    {p}
                  </In>
                </li>
              ))}
            </ul>
          </In>
        ))}
      </div>
      <Takeaway delay={1.8} className="absolute inset-x-16 top-[586px]">{slide.closing}</Takeaway>
    </Stage>
  );
}

export function Truth({ slide }: S<'truth'>) {
  return (
    <Stage slide={slide} tone="night">
      <In from="stamp" delay={0.4} className="absolute left-16 top-[150px]">
        <p className="u-display text-[210px] font-extrabold! leading-none text-[#ffc145]">{slide.answer}</p>
      </In>
      <In delay={0.9} className="absolute left-16 top-[384px]">
        <p className="u-display text-[36px]">But know the facts.</p>
      </In>
      <ul className="absolute right-16 top-[136px] w-[620px]">
        {slide.facts.map((f, i) => (
          <li key={f}>
            <In from="right" delay={1 + i * 0.3} className="flex min-h-[62px] items-center gap-5 border-b border-[var(--u-line)]! py-2.5">
              <span className="h-3 w-3 shrink-0 rounded-full bg-[#f3c8bb]" />
              <span className="text-[22px] font-medium leading-snug">{f}</span>
            </In>
          </li>
        ))}
      </ul>
      <In delay={3} className="absolute inset-x-16 top-[566px]">
        <p className="text-[25px] leading-snug">
          <span className="text-[var(--u-mute)]">{slide.closing[0]}</span>{' '}
          <span className="font-bold text-[#ffc145]">{slide.closing[1]}</span>
        </p>
      </In>
    </Stage>
  );
}

const STEP = 1000;
const COST_BG = ['#2b5d8f', '#6fa3d4', '#b5d1ec'];
const BAR_H = 404;

export function Cost({ slide }: S<'cost'>) {
  const still = useStill();
  const start = () => slide.costs.map((c) => c.amount);
  const [amounts, setAmounts] = useState(start);
  const [award, setAward] = useState(slide.scholarship);

  const total = amounts.reduce((a, b) => a + b, 0);
  const paid = Math.min(award, total);
  const rest = total - paid;
  const shownTotal = useCount(total, 0.9);
  const shownRest = useCount(rest, 2);
  const changed = award !== slide.scholarship || amounts.some((a, i) => a !== slide.costs[i].amount);

  const clamp = (n: number) => Math.max(0, Math.min(99000, n));
  const reset = () => {
    setAmounts(start());
    setAward(slide.scholarship);
  };

  return (
    <Stage slide={slide}>
      <In delay={0.1} className="absolute left-16 top-[98px]">
        <p className="text-[21px] text-[var(--u-mute)]">{slide.disclaimer}</p>
      </In>

      <div className="absolute left-16 top-[148px] w-[700px]">
        {slide.costs.map((c, i) => (
          <Row
            key={c.id}
            delay={0.25 + i * 0.2}
            color={COST_BG[i]}
            label={c.label}
            value={usd(amounts[i])}
            onLess={() => setAmounts((a) => a.map((v, k) => (k === i ? clamp(v - STEP) : v)))}
            onMore={() => setAmounts((a) => a.map((v, k) => (k === i ? clamp(v + STEP) : v)))}
          />
        ))}
        <In delay={0.9} className="flex h-[74px] items-center justify-between border-y-[3px] border-[var(--u-ink)]! pr-[118px]">
          <span className="u-display text-[28px]">Estimated total cost</span>
          <span className="u-display text-[34px] tabular-nums">{usd(shownTotal)}</span>
        </In>
        <Row
          delay={1.3}
          color="#1f7a57"
          label="Scholarship"
          value={`− ${usd(award)}`}
          onLess={() => setAward((v) => clamp(v - STEP))}
          onMore={() => setAward((v) => clamp(v + STEP))}
        />
        <In delay={1.9} className="mt-2 flex h-[92px] items-center justify-between rounded-2xl bg-[#ffc145] pl-6 pr-[118px] text-[#1d3048]">
          <span className="u-display max-w-[280px] text-[27px] leading-tight">Estimated remaining cost</span>
          <span className="u-display text-[46px] tabular-nums">{usd(shownRest)}</span>
        </In>
      </div>

      {/* the same numbers as one bar */}
      <div className="absolute right-[96px] top-[136px] flex w-[330px] gap-6" style={{ height: BAR_H }}>
        <div className="flex w-[126px] flex-col overflow-hidden rounded-2xl bg-[var(--u-soft)]">
          {amounts.map((a, i) => (
            <motion.div
              key={slide.costs[i].id}
              style={{ background: COST_BG[i] }}
              initial={still ? false : { height: 0 }}
              animate={{ height: total ? (a / total) * BAR_H : 0 }}
              transition={{ duration: 0.5, delay: still || changed ? 0 : 0.3 + i * 0.2, ease: EASE }}
            />
          ))}
        </div>
        <div className="flex w-[180px] flex-col">
          <motion.div
            className="flex flex-col justify-center overflow-hidden rounded-2xl bg-[#1f7a57] px-5 text-white"
            initial={still ? false : { height: 0 }}
            animate={{ height: total ? (paid / total) * BAR_H : 0 }}
            transition={{ duration: 0.7, delay: still || changed ? 0 : 1.4, ease: EASE }}
          >
            <span className="text-[20px] font-semibold leading-tight">Scholarship pays</span>
          </motion.div>
          <motion.div
            className="flex flex-1 flex-col justify-center overflow-hidden rounded-2xl bg-[#ffc145] px-5 text-[#1d3048]"
            initial={still ? false : { opacity: 0 }}
            animate={{ opacity: rest > 0 ? 1 : 0 }}
            transition={{ duration: 0.4, delay: still || changed ? 0 : 2 }}
          >
            <span className="text-[20px] font-bold leading-tight">You pay</span>
          </motion.div>
        </div>
      </div>
      <In delay={2.5} className="absolute inset-x-16 top-[588px] flex items-center justify-between">
        <p className="text-[23px] font-semibold text-[var(--u-rust)]">{slide.formula}</p>
        {changed && (
          <button type="button" onClick={reset} className="flex items-center gap-2 rounded-full bg-[var(--u-soft)] px-5 py-2 text-[18px] font-semibold">
            <PiArrowCounterClockwiseBold className="h-5 w-5" aria-hidden /> Back to the example
          </button>
        )}
      </In>
    </Stage>
  );
}

function Row({ label, value, color, delay, onLess, onMore }: { label: string; value: string; color: string; delay: number; onLess: () => void; onMore: () => void }) {
  const btn = 'flex h-10 w-10 items-center justify-center rounded-full bg-[var(--u-soft)] text-[var(--u-ink)] transition-colors hover:bg-[var(--u-line)]';
  return (
    <In from="left" delay={delay} className="flex h-[62px] items-center gap-4">
      <span className="h-6 w-6 shrink-0 rounded-md" style={{ background: color }} />
      <span className="flex-1 text-[24px]">{label}</span>
      <span className="text-[28px] font-bold tabular-nums">{value}</span>
      <span className="flex w-[102px] justify-end gap-2">
        <button type="button" aria-label={`${label}: $1,000 less`} onClick={onLess} className={btn}><PiMinusBold className="h-5 w-5" /></button>
        <button type="button" aria-label={`${label}: $1,000 more`} onClick={onMore} className={btn}><PiPlusBold className="h-5 w-5" /></button>
      </span>
    </In>
  );
}
