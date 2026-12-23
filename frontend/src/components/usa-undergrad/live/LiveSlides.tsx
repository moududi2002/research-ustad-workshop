// src/components/usa-undergrad/live/LiveSlides.tsx — the four live slides
'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PiCheckBold, PiHeartFill } from 'react-icons/pi';
import { activityAdmin } from '@/lib/fc-batch01/activity-client';
import { surveyData, wallData, type SurveyQuestion, type WallCard } from '@/data/usa-undergrad/live-types';
import type { UsaSlide } from '@/data/usa-undergrad/slides';
import { cn } from '@/lib/utils';
import { EASE, In, Stage, Takeaway } from '../kit';
import UsaIcon from '../UsaIcon';
import { LivePanel, QrOverlay, useUsaLive } from './LivePanel';

type S<K extends UsaSlide['scene']> = { slide: Extract<UsaSlide, { scene: K }> };

const Held = () => (
  <p className="text-[21px] font-semibold text-[var(--u-rust)]" role="status">Answers are coming in. The result appears when time is up.</p>
);

/* ---------------- 03 · where are you right now? ---------------- */
export function LiveStart({ slide }: S<'live-start'>) {
  const live = useUsaLive(slide.live);
  const d = surveyData(live.view);
  const options = d?.questions[0]?.options;
  const show = Boolean(d && d.submissions > 0 && !d.resultsHidden);
  const top = show && options ? Math.max(...options.map((o) => o.count)) : 0;

  return (
    <Stage slide={slide} tag="Interactive" overlay={<QrOverlay live={live} />}>
      <In delay={0.1} className="absolute left-16 top-[102px]">
        <p className="text-[26px] text-[var(--u-mute)]">{slide.question}</p>
      </In>
      <ul className="absolute left-16 top-[158px] w-[800px] space-y-3.5" style={live.isPrint ? { width: 1152 } : undefined}>
        {slide.options.map((o, i) => {
          const r = options?.find((x) => x.id === o.id);
          const lead = show && r && r.count === top;
          return (
            <li key={o.id}>
              <In from="left" delay={0.2 + i * 0.12} className="relative flex h-[78px] items-center gap-5 overflow-hidden rounded-2xl bg-[var(--u-card)] pl-4 pr-6">
                <motion.span
                  aria-hidden
                  className="absolute inset-y-0 left-0"
                  style={{ background: lead ? '#ffc145' : 'var(--u-soft)' }}
                  initial={false}
                  animate={{ width: `${show ? (r?.pct ?? 0) : 0}%` }}
                  transition={{ duration: 0.6, ease: EASE }}
                />
                <span className="u-display relative flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-xl bg-[#1d3048] text-[26px] text-white">
                  {o.id.toUpperCase()}
                </span>
                <span className={cn('relative flex-1 text-[23px] font-semibold leading-tight', lead && 'text-[#1d3048]')}>{o.text}</span>
                {show && <span className={cn('u-display relative text-[30px] tabular-nums', lead && 'text-[#1d3048]')}>{r?.pct ?? 0}%</span>}
              </In>
            </li>
          );
        })}
      </ul>
      {d?.resultsHidden && live.mode === 'live' && <div className="absolute left-16 top-[620px]"><Held /></div>}
      <LivePanel live={live} slug={slide.live.slug} />
    </Stage>
  );
}

/* ---------------- 10 · student profile ---------------- */
function Bars({ q, short }: { q: SurveyQuestion; short?: boolean }) {
  const top = Math.max(...q.options.map((o) => o.count));
  return (
    <ul className={short ? 'space-y-1' : 'space-y-2.5'}>
      {q.options.map((o) => (
        <li key={o.id}>
          <div className="flex justify-between text-[18px] font-semibold leading-snug">
            <span>{o.label}</span>
            <span className="tabular-nums">{o.pct}%</span>
          </div>
          <div className={cn('mt-1 overflow-hidden rounded-full bg-[var(--u-soft)]', short ? 'h-[10px]' : 'h-4')}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: o.count === top && top > 0 ? '#ffc145' : 'var(--u-blue)' }}
              initial={{ width: 0 }}
              animate={{ width: `${o.pct}%` }}
              transition={{ duration: 0.6, ease: EASE }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function LiveProfile({ slide }: S<'live-profile'>) {
  const live = useUsaLive(slide.live);
  const d = surveyData(live.view);
  const [at, setAt] = useState(0);
  const show = Boolean(d && d.submissions > 0 && !d.resultsHidden);
  const q = show ? d?.questions[at] : undefined;

  return (
    <Stage slide={slide} tag="Interactive" overlay={<QrOverlay live={live} />}>
      <ol className={cn('absolute left-16 top-[132px] space-y-3 transition-[width] duration-500', q ? 'w-[430px]' : live.isPrint ? 'w-[1152px]' : 'w-[800px]')}>
        {slide.questions.map((it, i) => {
          const on = Boolean(q) && i === at;
          return (
            <li key={it.title}>
              <In from="left" delay={0.2 + i * 0.13}>
                <button
                  type="button"
                  disabled={!q}
                  aria-pressed={on}
                  onClick={() => setAt(i)}
                  className={cn('flex h-[78px] w-full items-center gap-4 rounded-2xl px-5 text-left transition-colors', on ? 'bg-[#2b5d8f] text-white' : 'bg-[var(--u-card)]')}
                >
                  <UsaIcon name={it.icon} className={cn('h-11 w-11 shrink-0', on ? 'text-[#ffc145]' : 'text-[var(--u-blue)]')} />
                  <span className={cn('font-semibold leading-tight', q ? 'text-[19px]' : 'text-[24px]')}>{it.title}</span>
                </button>
              </In>
            </li>
          );
        })}
      </ol>
      {q && (
        <div className="absolute left-[530px] top-[132px] h-[438px] w-[370px] rounded-2xl bg-[var(--u-card)] px-6 py-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={q.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <Bars q={q} short={q.options.length > 5} />
            </motion.div>
          </AnimatePresence>
        </div>
      )}
      <div className="absolute left-16 top-[592px] w-[840px]">
        {d?.resultsHidden && live.mode === 'live' ? <Held /> : <Takeaway delay={1.1}>{slide.closing}</Takeaway>}
      </div>
      <LivePanel live={live} slug={slide.live.slug} />
    </Stage>
  );
}

/* ---------------- next 3 actions ---------------- */
const FIELD = ['research', 'document', 'explore'];
const NOTE = ['#ffc145', '#cfe0f1', '#f3c8bb'];

export function LiveActions({ slide }: S<'live-actions'>) {
  const live = useUsaLive(slide.live);
  const d = wallData(live.view);
  const cards = (d?.cards ?? []).slice(-3).reverse();

  return (
    <Stage slide={slide} tag="Interactive" overlay={<QrOverlay live={live} />}>
      <div className="absolute left-16 top-[132px] grid w-[836px] grid-cols-3 gap-5" style={live.isPrint ? { width: 1152 } : undefined}>
        {slide.prompts.map((p, i) => (
          <div key={p.title}>
            <In from="pop" delay={0.2 + i * 0.25} className={cn('rounded-3xl p-6 text-[#1d3048] transition-all', cards.length ? 'h-[150px]' : 'h-[420px]')} style={{ background: NOTE[i] }}>
              <div className={cn('flex h-full', cards.length ? 'items-center gap-4' : 'flex-col justify-between')}>
                {cards.length ? (
                  <UsaIcon name={p.icon} className="h-12 w-12 shrink-0" />
                ) : (
                  <span className="flex items-start justify-between">
                    <span className="u-display text-[110px] font-extrabold! leading-[0.8]">{i + 1}</span>
                    <UsaIcon name={p.icon} className="h-[70px] w-[70px]" />
                  </span>
                )}
                <span className={cn('font-bold leading-tight', cards.length ? 'text-[19px]' : 'text-[29px]')}>{p.title}</span>
              </div>
            </In>
            <ul className="mt-3 space-y-2.5">
              <AnimatePresence initial={false}>
                {cards.map((c) => (
                  <motion.li
                    key={c.id}
                    layout
                    initial={{ opacity: 0, y: -18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex h-[84px] flex-col justify-center rounded-xl bg-[var(--u-card)] px-4"
                  >
                    <p className="line-clamp-2 break-words text-[18px] font-semibold leading-tight">{c.values[FIELD[i]]}</p>
                    {c.name && <p className="mt-0.5 truncate text-[15px] text-[var(--u-mute)]">{c.name}</p>}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        ))}
      </div>
      <div className="absolute left-16 top-[590px]">
        {d?.resultsHidden && live.mode === 'live' ? <Held /> : <Takeaway delay={1}>{slide.closing}</Takeaway>}
      </div>
      <LivePanel live={live} slug={slide.live.slug} hint="Scan to write yours" />
    </Stage>
  );
}

/* ---------------- final Q&A ---------------- */
const order = (a: WallCard, b: WallCard) =>
  Number(a.answered) - Number(b.answered) || b.votes - a.votes || a.createdAt.localeCompare(b.createdAt);

export function LiveQuestions({ slide }: S<'live-questions'>) {
  const live = useUsaLive(slide.live);
  const d = wallData(live.view);
  const cards = (d?.cards ?? []).slice().sort(order);
  const { run, canControl, busy } = live;

  return (
    <Stage slide={slide} tag="Interactive" overlay={<QrOverlay live={live} />}>
      <In delay={0.1} className="absolute left-16 top-[102px]">
        <p className="text-[25px] text-[var(--u-mute)]">{slide.question}</p>
      </In>

      {cards.length === 0 ? (
        <div className="absolute left-16 top-[158px] w-[836px]" style={live.isPrint ? { width: 1152 } : undefined}>
          <In delay={0.3}>
            <p className="u-display text-[26px]">We can discuss</p>
          </In>
          <ul className="mt-5 grid grid-cols-2 gap-4">
            {slide.topics.map((t, i) => (
              <li key={t}>
                <In from="pop" delay={0.4 + i * 0.12} className="flex h-[86px] items-center rounded-3xl rounded-bl-md bg-[var(--u-card)] px-7 text-[25px] font-semibold">
                  {t}
                </In>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className="absolute left-16 top-[154px] h-[366px] w-[836px] space-y-3 overflow-y-auto pr-3" tabIndex={0} aria-label="Questions from students">
          {cards.map((c) => (
            <motion.li key={c.id} layout transition={{ duration: 0.4, ease: EASE }}>
              <button
                type="button"
                disabled={!canControl || busy !== null}
                aria-pressed={c.answered}
                title={canControl ? (c.answered ? 'Mark as not answered' : 'Mark as answered') : undefined}
                onClick={() => void run(`a-${c.id}`, () => activityAdmin(slide.live.slug, 'reveal', { itemId: c.id, revealed: !c.answered }))}
                className={cn('flex min-h-[80px] w-full items-center gap-5 rounded-2xl px-5 py-3 text-left', c.answered ? 'bg-[var(--u-soft)]' : 'bg-[var(--u-card)]')}
              >
                <span className={cn('flex w-[64px] shrink-0 items-center justify-center gap-1.5 rounded-xl py-2 text-[21px] font-bold', c.answered ? 'bg-[#1f7a57] text-white' : 'bg-[#ffc145] text-[#1d3048]')}>
                  {c.answered ? <PiCheckBold className="h-6 w-6" aria-label="Answered" /> : <><PiHeartFill className="h-5 w-5" aria-label="Votes" />{c.votes}</>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block break-words text-[22px] font-semibold leading-snug', c.answered && 'text-[var(--u-mute)]')}>{c.values.question}</span>
                  {c.name && <span className="block truncate text-[16px] text-[var(--u-mute)]">{c.name}</span>}
                </span>
              </button>
            </motion.li>
          ))}
        </ul>
      )}

      <In delay={1.2} className="absolute left-16 top-[540px] w-[836px]" style={live.isPrint ? { width: 1152 } : undefined}>
        <div className="flex h-[92px] items-center gap-7 rounded-3xl bg-[#1d3048] px-8 text-white ring-1 ring-white/15">
          <p className="u-display shrink-0 text-[29px] text-[#ffc145]">{slide.thanks}</p>
          <p className="text-[19px] font-medium leading-snug">{slide.closing}</p>
        </div>
      </In>
      <LivePanel live={live} slug={slide.live.slug} hint="Scan to ask" />
    </Stage>
  );
}
