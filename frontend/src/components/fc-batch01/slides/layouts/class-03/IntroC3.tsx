// src/components/fc-batch01/slides/layouts/class-03/IntroC3.tsx
'use client';

// Session 03 · ice-breaker (live flow / Sankey poll) and "what is methodology".

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiChevronRight, FiTool, FiMap } from 'react-icons/fi';
import type { C3IcebreakerSlide, C3MethodologySlide } from '@/data/fc-batch01/class-03/slide-types';
import type { ActivityPublicView } from '@/data/fc-batch01/live/activity-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Icon from '../../primitives/Icon';
import { LIVE_COLORS } from '../../../live/LiveVisuals';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay, StatTrio } from '../../../live/PresenterKit';
import { useSlideLive } from '../activities/useSlideLive';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Ice-breaker — live flow of the class's design choices               */
/* ------------------------------------------------------------------ */

export function C3Icebreaker({ slide }: { slide: C3IcebreakerSlide }) {
  const { isPrint, view, mode, offsetMs, joinUrl } = useSlideLive(slide.live);
  const [qrOpen, setQrOpen] = useState(false);
  const path = view?.path;

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9 pb-3"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="Four quick taps — your answers become one path" />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <div className="flex items-stretch gap-4">
        <Reveal from="left" className="flex-1">
          <div className="relative h-[118px] overflow-hidden rounded-2xl bg-gradient-to-r from-[#333456] to-[#3A5A78] px-7 py-4 text-white shadow-md">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-white/15 px-3 py-0.5 text-[11.5px] font-bold uppercase tracking-[0.18em]">Let’s think like a researcher</span>
              {slide.live && !isPrint && <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} />}
            </div>
            <p className="mt-2 font-serif text-[25px] font-semibold leading-tight">{slide.title}</p>
            <p className="mt-1 text-[15px] italic text-white/85">“{slide.question}”</p>
          </div>
        </Reveal>
        <Reveal delay={0.1} from="right">
          <div className="[&>button]:h-[118px]">
            <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} />
          </div>
        </Reveal>
      </div>

      <Reveal delay={0.15}>
        <div className="mt-3 flex items-center gap-2">
          {slide.steps.map((s, i) => (
            <span key={s.title} className="flex items-center gap-2">
              <span className="rounded-full border border-border bg-surface px-3 py-1 text-[12.5px]">
                <b className="text-accent">
                  {i + 1}. {s.title}
                </b>{' '}
                <span className="text-foreground-muted">· {s.detail}</span>
              </span>
              {i < slide.steps.length - 1 && <FiChevronRight className="h-4 w-4 text-foreground-subtle" />}
            </span>
          ))}
          {view && (
            <span className="ml-auto w-[300px]">
              <StatTrio joined={view.stats.joined} submitted={view.stats.submitted} pending={view.stats.pending} size="sm" />
            </span>
          )}
        </div>
      </Reveal>

      <Reveal delay={0.25}>
        <div className="mt-3 rounded-2xl border border-border bg-surface px-4 pb-2 pt-3 shadow-sm">
          <div className="grid grid-cols-4 gap-4">
            {slide.path.map((st, si) => (
              <div key={st.id}>
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">
                  {si + 1}. {st.label}
                </p>
                <ul className="mt-1 space-y-0.5">
                  {st.options.map((o, oi) => (
                    <li key={o.id} className="flex items-center gap-1.5 text-[12.5px]">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: LIVE_COLORS[oi] }} />
                      <span className="flex-1 truncate">{o.label}</span>
                      <span className="font-mono font-semibold tabular-nums" style={{ color: LIVE_COLORS[oi] }}>
                        {path?.steps[si]?.percents[o.id] ?? 0}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Sankey slide={slide} path={path} />
        </div>
      </Reveal>

      <Reveal delay={0.4}>
        <p className="mt-2.5 text-center font-serif text-[18px] font-semibold text-highlight">{slide.keyMessage}</p>
      </Reveal>
    </SlideFrame>
  );
}

const SK_W = 1120;
const SK_H = 196;
const NODE_W = 14;
const GAP = 6;

function Sankey({ slide, path }: { slide: C3IcebreakerSlide; path?: ActivityPublicView['path'] }) {
  const has = Boolean(path && path.links.length);
  const geo = useMemo(() => {
    const cols = slide.path.length;
    const colW = SK_W / cols;
    const usable = SK_H - GAP * 3;
    const nodes = slide.path.map((st, si) => {
      const x = si === 0 ? 4 : si === cols - 1 ? SK_W - NODE_W - 4 : colW * si + colW / 2 - NODE_W / 2;
      let y = 0;
      return st.options.map((o, oi) => {
        const pct = has ? (path!.steps[si]?.percents[o.id] ?? 0) : 25;
        const h = Math.max(has ? 2 : 0, (pct / 100) * usable);
        const n = { id: o.id, x, y, h, color: LIVE_COLORS[oi] };
        y += h + GAP;
        return n;
      });
    });
    const out = nodes.map((col) => Object.fromEntries(col.map((n) => [n.id, n.y])));
    const inn = nodes.map((col) => Object.fromEntries(col.map((n) => [n.id, n.y])));
    const bands = (path?.links ?? [])
      .slice()
      .sort((a, b) => a.step - b.step)
      .map((l) => {
        const a = nodes[l.step].find((n) => n.id === l.from);
        const b = nodes[l.step + 1]?.find((n) => n.id === l.to);
        if (!a || !b) return null;
        const w = l.share * usable;
        const y0 = out[l.step][l.from];
        const y1 = inn[l.step + 1][l.to];
        out[l.step][l.from] += w;
        inn[l.step + 1][l.to] += w;
        const x0 = a.x + NODE_W;
        const x1 = b.x;
        const mx = (x0 + x1) / 2;
        const d = `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1} L${x1},${y1 + w} C${mx},${y1 + w} ${mx},${y0 + w} ${x0},${y0 + w} Z`;
        return { key: `${l.step}-${l.from}-${l.to}`, d, color: a.color };
      })
      .filter(Boolean) as { key: string; d: string; color: string }[];
    return { nodes, bands };
  }, [slide.path, path, has]);

  return (
    <div className="relative mt-2">
      <svg viewBox={`0 0 ${SK_W} ${SK_H}`} className="h-[196px] w-full" role="img" aria-label="Flow of the class's design choices">
        {geo.bands.map((b) => (
          <motion.path key={b.key} d={b.d} fill={b.color} initial={{ opacity: 0 }} animate={{ opacity: 0.28 }} transition={{ duration: 0.6 }} />
        ))}
        {geo.nodes.flat().map((n, i) => (
          <motion.rect
            key={`${i}-${n.id}`}
            x={n.x}
            width={NODE_W}
            rx={3}
            fill={has ? n.color : 'transparent'}
            stroke={n.color}
            strokeDasharray={has ? undefined : '4 3'}
            initial={false}
            animate={{ y: n.y, height: Math.max(n.h, has ? 0 : 40) }}
            transition={{ type: 'spring', stiffness: 90, damping: 18 }}
          />
        ))}
      </svg>
      {!has && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-[14px] italic text-foreground-subtle">
          Each phone becomes one path — the bands grow as answers arrive
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* What is methodology — toolbox vs blueprint                          */
/* ------------------------------------------------------------------ */

export function C3Methodology({ slide }: { slide: C3MethodologySlide }) {
  const [view, setView] = useState<'methods' | 'methodology'>('methodology');
  return (
    <SlideFrame eyebrow={slide.eyebrow} title={slide.title}>
      <div className="grid grid-cols-[1fr_400px] gap-5">
        <div>
          <Reveal>
            <p className="rounded-2xl border border-accent/25! bg-accent-soft/50 px-5 py-3.5 text-[16px] leading-relaxed">{slide.definition}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">A methodology answers…</p>
          </Reveal>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {slide.answers.map((a, i) => (
              <Reveal key={a.q} delay={0.15 + i * 0.06} from="scale">
                <div className="flex h-[62px] items-center gap-3 rounded-xl border border-border bg-surface px-3.5 shadow-sm">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
                    <Icon name={a.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <span className="text-[14px] font-semibold leading-snug">{a.q}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.3} from="right">
          <div className="h-[372px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="inline-flex rounded-full border border-border p-1">
              {(['methods', 'methodology'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setView(k)}
                  className={cn('rounded-full px-3.5 py-1 text-[12.5px] font-semibold', view === k ? 'bg-accent text-white' : 'text-foreground-muted')}
                >
                  {k === 'methods' ? 'Research methods' : 'Research methodology'}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              {view === 'methods' ? (
                <motion.div key="m" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} className="mt-4">
                  <p className="flex items-center gap-2 font-sans text-[18px] font-bold">
                    <FiTool className="h-5 w-5 text-highlight" /> The toolbox
                  </p>
                  <p className="mt-1 text-[14px] text-foreground-muted">{slide.methods.text}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {slide.methods.examples.map((e, i) => (
                      <motion.span
                        key={e}
                        initial={{ y: 14, opacity: 0, rotate: -4 }}
                        animate={{ y: 0, opacity: 1, rotate: 0 }}
                        transition={{ delay: 0.1 + i * 0.08 }}
                        className="rounded-xl border-2 border-dashed border-highlight/40! bg-highlight/[0.06] px-3 py-3 text-center text-[14px] font-semibold"
                      >
                        {e}
                      </motion.span>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div key="y" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mt-4">
                  <p className="flex items-center gap-2 font-sans text-[18px] font-bold">
                    <FiMap className="h-5 w-5 text-accent" /> The blueprint
                  </p>
                  <p className="mt-1 text-[14px] text-foreground-muted">{slide.methodology}</p>
                  <svg viewBox="0 0 360 150" className="mt-3 w-full" aria-hidden>
                    <rect x="2" y="2" width="356" height="146" rx="12" fill="rgb(58 90 120 / 0.08)" stroke="#3A5A78" strokeDasharray="5 4" />
                    {['Question', 'Design', 'Data', 'Analysis'].map((t, i) => (
                      <g key={t}>
                        <motion.rect
                          x={14 + i * 86}
                          y={52}
                          width={74}
                          height={44}
                          rx={10}
                          fill="#3A5A78"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.15 + i * 0.15 }}
                        />
                        <text x={51 + i * 86} y={79} textAnchor="middle" fontSize="12" fontWeight="700" fill="white">
                          {t}
                        </text>
                        {i < 3 && <path d={`M${88 + i * 86},74 l10,0`} stroke="#C99589" strokeWidth="3" />}
                      </g>
                    ))}
                    <text x="180" y="128" textAnchor="middle" fontSize="11.5" fill="rgb(var(--foreground-muted))">
                      why each tool · in what order · how it connects
                    </text>
                  </svg>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
      <Reveal delay={0.6}>
        <p className="mt-4 rounded-xl bg-highlight/10 px-4 py-2.5 text-center text-[15px] font-semibold text-highlight">Remember: {slide.remember}</p>
      </Reveal>
    </SlideFrame>
  );
}
