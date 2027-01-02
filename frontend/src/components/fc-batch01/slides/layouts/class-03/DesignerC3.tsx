// src/components/fc-batch01/slides/layouts/class-03/DesignerC3.tsx
'use client';

// Activity 03 · Research Designer — Swap & Review.
// Phase 1: groups design a methodology on one phone. Phase 2 (admin "Start
// swap"): each phone receives another group's design and checks whether it
// could be repeated. The board shows designs per scenario with a live
// reproducibility score; a challenge wheel picks a question for each group.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowRight, FiEye, FiEyeOff, FiRepeat, FiTarget, FiX } from 'react-icons/fi';
import type { C3DesignerSlide } from '@/data/fc-batch01/class-03/slide-types';
import type { DesignCardView, DesignField } from '@/data/fc-batch01/live/activity-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import Icon from '../../primitives/Icon';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay, StatTrio } from '../../../live/PresenterKit';
import { useGroupShared } from '@/lib/fc-batch01/group-client';
import { useIsPrint } from '../../primitives/DeckMode';
import GroupDesignerC3 from './GroupDesignerC3';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { cn } from '@/lib/utils';

export const SCEN_COLORS: Record<string, string> = { A: '#3A5A78', B: '#333456', C: '#C99589' };

// With Group mode on (Classroom Management) the slide runs the virtual groups;
// off, in print, or without the server it is the one-phone-per-group activity.
export function C3Designer({ slide }: { slide: C3DesignerSlide }) {
  const isPrint = useIsPrint();
  const { shared, apply, offset } = useGroupShared(slide.live?.slug ?? '', Boolean(slide.live) && !isPrint);
  if (shared?.enabled) {
    return (
      <GroupDesignerC3
        slide={slide}
        shared={shared}
        apply={apply}
        offsetMs={offset}
        colors={SCEN_COLORS}
        wheel={
          <div onClick={(e) => e.stopPropagation()} className="rounded-3xl bg-surface p-7 shadow-2xl">
            <ChallengeWheel items={slide.challenges} size={360} />
          </div>
        }
      />
    );
  }
  return <SimpleDesigner slide={slide} />;
}

function SimpleDesigner({ slide }: { slide: C3DesignerSlide }) {
  const { isPrint, view, mode, offsetMs, joinUrl } = useSlideLive(slide.live);
  const [qrOpen, setQrOpen] = useState(false);
  const [board, setBoard] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [wheel, setWheel] = useState(false);
  const d = view?.design;
  const cards = d?.cards ?? [];
  const zoomed = cards.find((c) => c.id === zoom);
  const phase = d?.phase ?? 0;

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay key="qr" onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="One phone per group" />
            </StageOverlay>
          )}
          {zoomed && d && (
            <StageOverlay key="z" onClose={() => setZoom(null)}>
              <DesignZoom card={zoomed} fields={d.fields} checks={d.checks} scenario={slide.scenarios.find((s) => s.id === zoomed.values.scenario)} onClose={() => setZoom(null)} />
            </StageOverlay>
          )}
          {wheel && (
            <StageOverlay key="w" onClose={() => setWheel(false)}>
              <div onClick={(e) => e.stopPropagation()} className="rounded-3xl bg-surface p-7 shadow-2xl">
                <ChallengeWheel items={slide.challenges} size={360} />
              </div>
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <ActivityHeader
        activity={slide.activity}
        title={slide.title}
        instruction={slide.instruction}
        minutes={slide.minutes}
        status={
          slide.live && !isPrint ? (
            <span className="flex items-center gap-2">
              <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} />
              {view?.status === 'live' && (
                <span className="rounded-full bg-[#333456] px-3 py-1 text-[12px] font-bold text-white">
                  {phase === 0 ? 'Phase 1 · designing' : 'Phase 2 · swap & review'}
                </span>
              )}
            </span>
          ) : undefined
        }
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} label="Scan · one per group" /> : undefined}
      />

      <div className="relative mt-3 h-[386px] [perspective:1600px]">
        <motion.div initial={false} animate={{ rotateY: board && !isPrint ? 180 : 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="relative h-full w-full [transform-style:preserve-3d]">
          {/* front: brief */}
          <div className="absolute inset-0 grid grid-cols-[1fr_1fr_300px] gap-3.5 [backface-visibility:hidden]">
            <div className="space-y-2.5">
              {slide.scenarios.map((s, i) => (
                <Reveal key={s.id} delay={0.1 + i * 0.1} from="left">
                  <div className="flex h-[120px] gap-3 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                    <div className="flex w-[64px] shrink-0 flex-col items-center justify-center text-white" style={{ background: SCEN_COLORS[s.id] }}>
                      <span className="font-serif text-[30px] font-semibold leading-none">{s.id}</span>
                      <Icon name={s.icon} className="mt-1 h-4 w-4 opacity-80" />
                    </div>
                    <div className="py-3 pr-3">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: SCEN_COLORS[s.id] }}>
                        Scenario {s.id} · {s.label}
                      </p>
                      <p className="mt-1 font-serif text-[16.5px] leading-snug">“{s.title}”</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.25}>
              <div className="h-[386px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">How it runs</p>
                <ol className="mt-3 space-y-2.5">
                  {slide.phases.map((p, i) => (
                    <li key={p.name} className={cn('flex items-start gap-3 rounded-xl px-3 py-2', i === 2 ? 'border-2 border-[#C99589]/60! bg-[#C99589]/10' : 'bg-surface-muted/70')}>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3A5A78] text-[12px] font-bold text-white">{i === 2 ? <FiRepeat className="h-3.5 w-3.5" /> : i + 1}</span>
                      <span className="flex-1">
                        <span className="block text-[14px] font-bold leading-tight">{p.name}</span>
                        <span className="block text-[12px] text-foreground-muted">{p.detail}</span>
                      </span>
                      <span className="font-mono text-[12px] font-bold text-highlight">{p.minutes}′</span>
                    </li>
                  ))}
                </ol>
                {view && (
                  <div className="mt-3">
                    <StatTrio joined={view.stats.joined} submitted={view.stats.submitted} pending={view.stats.pending} size="sm" />
                  </div>
                )}
              </div>
            </Reveal>
            <Reveal delay={0.35} from="right">
              <div className="flex h-[386px] flex-col items-center rounded-2xl border border-border bg-surface p-3 shadow-sm">
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Challenge wheel</p>
                <ChallengeWheel items={slide.challenges} size={250} />
              </div>
            </Reveal>
          </div>

          {/* back: board */}
          {!isPrint && (
            <div className="absolute inset-0 grid grid-cols-3 gap-3 rounded-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]">
              {slide.scenarios.map((s) => {
                const list = cards.filter((c) => c.values.scenario === s.id);
                return (
                  <div key={s.id} className="flex min-h-0 flex-col rounded-2xl border border-border bg-surface-muted/50 p-2.5">
                    <p className="mb-2 rounded-lg px-3 py-1.5 text-[12.5px] font-bold text-white" style={{ background: SCEN_COLORS[s.id] }}>
                      {s.id} · {s.label} <span className="font-mono opacity-80">({list.length})</span>
                    </p>
                    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                      {list.length === 0 && <p className="pt-6 text-center text-[13px] italic text-foreground-subtle">No designs yet</p>}
                      <AnimatePresence>
                        {list.map((c) => (
                          <motion.button
                            key={c.id}
                            type="button"
                            layout
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            onClick={() => setZoom(c.id)}
                            className="flex w-full items-center gap-3 rounded-xl border border-border bg-surface p-2.5 text-left shadow-sm hover:shadow-md"
                          >
                            <ScoreRing score={c.reviews.score} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13.5px] font-bold">{c.name}</span>
                              <span className="line-clamp-2 block text-[11.5px] leading-snug text-foreground-muted">{c.values.rq}</span>
                              <span className="mt-1 flex flex-wrap gap-1">
                                <span className="rounded-full bg-accent-soft px-1.5 text-[10px] font-bold text-accent">{c.values.approach}</span>
                                <span className="rounded-full bg-surface-muted px-1.5 text-[10px] font-bold">{c.values.design}</span>
                              </span>
                            </span>
                          </motion.button>
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      {!isPrint && (
        <div className="mt-2.5 flex items-center justify-between">
          <p className="text-[13px] text-foreground-subtle">
            {d ? (
              <>
                <b className="font-mono text-foreground">{cards.length}</b> designs · <b className="font-mono text-foreground">{cards.filter((c) => c.reviews.count > 0).length}</b> reviewed · ring = “could we repeat it?” score
              </>
            ) : (
              'The board needs the live server — the brief works offline'
            )}
          </p>
          <div className="flex gap-2">
            <SmallButton onClick={() => setWheel(true)} icon={<FiTarget />}>
              Spin the wheel
            </SmallButton>
            <SmallButton primary onClick={() => setBoard((b) => !b)} icon={board ? <FiEyeOff /> : <FiEye />}>
              {board ? 'Back to brief' : 'Show designs'}
            </SmallButton>
          </div>
        </div>
      )}
    </SlideFrame>
  );
}

function ScoreRing({ score }: { score: number | null }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const v = score ?? 0;
  const color = score === null ? 'rgb(var(--border))' : v >= 80 ? '#0f766e' : v >= 50 ? '#d97706' : '#b91c1c';
  return (
    <span className="relative h-[46px] w-[46px] shrink-0">
      <svg viewBox="0 0 46 46" className="h-full w-full -rotate-90">
        <circle cx="23" cy="23" r={r} stroke="rgb(var(--surface-muted))" strokeWidth="5" fill="none" />
        <motion.circle cx="23" cy="23" r={r} stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray={c} initial={false} animate={{ strokeDashoffset: c * (1 - v / 100) }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold">{score === null ? '–' : `${v}`}</span>
    </span>
  );
}

function ChallengeWheel({ items, size }: { items: string[]; size: number }) {
  const [rot, setRot] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const n = items.length;
  const seg = 360 / n;
  const colors = ['#3A5A78', '#C99589', '#333456', '#0f766e', '#b45309'];

  const spin = () => {
    if (spinning) return;
    const target = Math.floor(Math.random() * n);
    // pointer at top: segment k centre sits at k*seg + seg/2 (clockwise from top)
    const base = Math.ceil(rot / 360) * 360 + 360 * 4;
    setRot(base + (360 - (target * seg + seg / 2)));
    setPicked(null);
    setSpinning(true);
    setTimeout(() => {
      setPicked(target);
      setSpinning(false);
    }, 3200);
  };

  const R = 100;
  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <div className="relative" style={{ width: size * 0.78, height: size * 0.78 }}>
        <svg viewBox="0 0 20 14" className="absolute left-1/2 top-[-6px] z-10 w-6 -translate-x-1/2" aria-hidden>
          <path d="M0 0 L20 0 L10 14 Z" fill="#111" />
        </svg>
        <motion.svg viewBox="-102 -102 204 204" className="h-full w-full" animate={{ rotate: rot }} transition={{ duration: 3, ease: [0.15, 0.85, 0.25, 1] }}>
          {items.map((q, k) => {
            const a0 = ((k * seg - 90) * Math.PI) / 180;
            const a1 = (((k + 1) * seg - 90) * Math.PI) / 180;
            const mid = (((k + 0.5) * seg - 90) * Math.PI) / 180;
            return (
              <g key={q}>
                <path d={`M0,0 L${R * Math.cos(a0)},${R * Math.sin(a0)} A${R},${R} 0 0,1 ${R * Math.cos(a1)},${R * Math.sin(a1)} Z`} fill={colors[k % colors.length]} stroke="white" strokeWidth="1.5" />
                <text x={62 * Math.cos(mid)} y={62 * Math.sin(mid)} textAnchor="middle" dominantBaseline="middle" fontSize="22" fontWeight="800" fill="white">
                  Q{k + 1}
                </text>
              </g>
            );
          })}
          <circle r="16" fill="white" stroke="#333456" strokeWidth="2" />
        </motion.svg>
        <button type="button" onClick={spin} className="absolute left-1/2 top-1/2 z-10 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full text-[11px] font-black text-[#333456]">
          SPIN
        </button>
      </div>
      <div className="mt-2 flex min-h-[64px] w-full items-center justify-center rounded-xl bg-surface-muted px-3 py-2 text-center">
        <AnimatePresence mode="wait">
          {picked !== null ? (
            <motion.p key={picked} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={cn('font-semibold leading-snug', size > 300 ? 'text-[20px]' : 'text-[13.5px]')}>
              Q{picked + 1}. {items[picked]}
            </motion.p>
          ) : (
            <p className="text-[12.5px] italic text-foreground-subtle">{spinning ? 'Spinning…' : 'Tap SPIN for each presenting group'}</p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function DesignZoom({
  card,
  fields,
  checks,
  scenario,
  onClose,
}: {
  card: DesignCardView;
  fields: DesignField[];
  checks: { id: string; label: string }[];
  scenario?: { id: string; label: string; title: string };
  onClose: () => void;
}) {
  return (
    <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.85, opacity: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 24 }} className="flex max-h-[660px] w-[1100px] flex-col rounded-3xl bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.18em]" style={{ color: SCEN_COLORS[scenario?.id ?? 'A'] }}>
            Scenario {scenario?.id} · {scenario?.label}
          </p>
          <h3 className="font-serif text-[28px] leading-tight">{card.name}</h3>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full border border-border p-2">
          <FiX className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-[1fr_330px] gap-5 overflow-y-auto">
        <div>
          <p className="rounded-xl bg-[#333456] px-4 py-2.5 font-serif text-[18px] text-white">
            <span className="mr-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">RQ</span>
            {card.values.rq}
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {fields
              .filter((f) => f.key !== 'rq')
              .map((f, i) => (
                <motion.div key={f.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} className="flex items-start gap-2 rounded-xl bg-surface-muted/80 px-3 py-2">
                  <FiArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-[#C99589]" />
                  <span>
                    <span className="block text-[10.5px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">{f.label}</span>
                    <span className="block text-[13.5px] leading-snug">{(card.values[f.key] ?? '').split('|').join(' · ')}</span>
                  </span>
                </motion.div>
              ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border p-4">
          <div className="flex items-center gap-3">
            <ScoreRing score={card.reviews.score} />
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Could another group repeat it?</p>
              <p className="text-[12px] text-foreground-muted">{card.reviews.count} review(s)</p>
            </div>
          </div>
          <ul className="mt-3 space-y-2">
            {checks.map((c) => {
              const v = card.reviews.checks[c.id] ?? 0;
              return (
                <li key={c.id}>
                  <p className="text-[12px] leading-snug">{c.label}</p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                      <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${card.reviews.count ? v : 0}%` }} />
                    </div>
                    <span className="w-9 text-right font-mono text-[11.5px] font-bold">{card.reviews.count ? `${v}%` : '–'}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          {card.reviews.tips.length > 0 && (
            <div className="mt-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-highlight">Reviewers suggest</p>
              {card.reviews.tips.map((t) => (
                <p key={t} className="mt-1 rounded-lg bg-highlight/10 px-2.5 py-1.5 text-[12.5px]">
                  “{t}”
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
