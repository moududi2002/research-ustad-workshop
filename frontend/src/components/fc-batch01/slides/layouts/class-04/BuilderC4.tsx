// src/components/fc-batch01/slides/layouts/class-04/BuilderC4.tsx
'use client';

// Activity 02 · From Dataset to Experimental Evaluation.
// Brief → groups plan on one phone each → board of pipelines per dataset →
// presenter reveals the expert check: every plan is auto-scored on seven
// checks and each dataset shows its hidden trap.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowLeft, FiCheck, FiEye, FiEyeOff, FiGrid, FiX } from 'react-icons/fi';
import type { C4BuilderSlide } from '@/data/fc-batch01/class-04/slide-types';
import { builderData, splitMulti, type ExperimentBuilderData, type PlanCard } from '@/data/fc-batch01/class-04/live-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { C4 } from './C4Icons';

const TONES = [C4.primary, C4.support, C4.secondary];

export function C4Builder({ slide }: { slide: C4BuilderSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [qrOpen, setQrOpen] = useState(false);
  const [board, setBoard] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const d = builderData(view);
  const keyOn = Boolean(d?.keyRevealed);
  const plans = d?.plans ?? [];
  const zoomed = plans.find((p) => p.id === zoom) ?? null;

  const toggleKey = () => {
    if (slide.live && canControl) void run('key', () => activityAdmin(slide.live!.slug, 'reveal', { itemId: '_key', revealed: !keyOn }));
  };

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="One phone per group" />
            </StageOverlay>
          )}
          {zoomed && d && (
            <StageOverlay onClose={() => setZoom(null)}>
              <PlanZoom plan={zoomed} data={d} onClose={() => setZoom(null)} />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <ActivityHeader
        activity={slide.activity}
        of={2}
        title={slide.title}
        instruction={slide.instruction}
        minutes={slide.minutes}
        status={slide.live && !isPrint ? <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} /> : undefined}
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} /> : undefined}
      />

      <AnimatePresence mode="wait">
        {!board ? (
          <motion.div key="brief" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 grid grid-cols-[1fr_300px_250px] gap-4">
            <Reveal delay={0.1}>
              <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Group tasks · on one phone</p>
                <ol className="mt-2.5 grid grid-cols-2 gap-2">
                  {slide.tasks.map((t, i) => (
                    <motion.li
                      key={t}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + i * 0.06 }}
                      className="flex h-[58px] items-center gap-2.5 rounded-xl bg-surface-muted/80 px-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white" style={{ background: i < 4 ? C4.primary : C4.secondary }}>
                        {i + 1}
                      </span>
                      <span className="text-[13.5px] font-semibold leading-tight">{t}</span>
                    </motion.li>
                  ))}
                </ol>
              </div>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="flex h-full flex-col gap-2">
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">Pick one real dataset</p>
                {slide.datasets.map((ds, i) => (
                  <div key={ds.id} className="flex flex-1 flex-col justify-center rounded-2xl px-4 text-white" style={{ background: TONES[i] }}>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">{ds.label}</p>
                    <p className="text-[17px] font-bold leading-tight">{ds.title}</p>
                    {d && <p className="mt-0.5 text-[11.5px] text-white/80">{plans.filter((p) => p.dataset === ds.id).length} group plans</p>}
                  </div>
                ))}
              </div>
            </Reveal>
            <Reveal delay={0.3} from="right">
              <div className="flex h-full flex-col gap-2.5">
                <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
                  <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">Timing</p>
                  {slide.phases.map((p) => (
                    <p key={p.name} className="mt-1 flex justify-between text-[13px]">
                      <span>{p.name}</span>
                      <span className="font-mono font-bold">{p.minutes}′</span>
                    </p>
                  ))}
                </div>
                <div className="flex-1 rounded-2xl p-3.5 text-white" style={{ background: C4.support }}>
                  <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-white/65">Discuss</p>
                  <ul className="mt-1.5 space-y-1.5">
                    {slide.discussion.map((q) => (
                      <li key={q} className="text-[13px] leading-snug">
                        {q}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          </motion.div>
        ) : (
          <motion.div key="board" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 grid grid-cols-3 gap-3">
            {slide.datasets.map((ds, i) => {
              const mine = plans.filter((p) => p.dataset === ds.id);
              const info = d?.datasets.find((x) => x.id === ds.id);
              return (
                <div key={ds.id} className="flex h-[392px] flex-col rounded-2xl border border-border bg-surface-muted/50">
                  <p className="rounded-t-2xl px-3 py-1.5 text-[13px] font-bold text-white" style={{ background: TONES[i] }}>
                    {ds.label} · {ds.title} <span className="font-normal opacity-75">({mine.length})</span>
                  </p>
                  <div className="flex-1 space-y-2 overflow-hidden p-2">
                    {mine.length === 0 && <p className="p-2 text-[12px] italic text-foreground-subtle">Waiting for plans…</p>}
                    {mine.slice(0, 4).map((p) => (
                      <motion.button
                        key={p.id}
                        type="button"
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        onClick={() => setZoom(p.id)}
                        className="block w-full rounded-xl border border-border bg-surface p-2.5 text-left shadow-sm hover:border-accent!"
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[14px] font-bold">{p.name}</span>
                          {p.score !== undefined && <ScoreBadge score={p.score} />}
                        </span>
                        <span className="mt-1.5 flex gap-1">
                          {(d?.checks ?? []).map((c) => (
                            <span
                              key={c.id}
                              title={c.label}
                              className="h-2 flex-1 rounded-full"
                              style={{ background: p.checks ? (p.checks[c.id] ? C4.good : C4.bad) : '#cfd5dd' }}
                            />
                          ))}
                        </span>
                        <span className="mt-1.5 flex flex-wrap gap-1 text-[11px]">
                          <Chip>{labelOf(d?.metrics, p.values.metric)}</Chip>
                          <Chip>{labelOf(d?.splits, p.values.split)}</Chip>
                        </span>
                      </motion.button>
                    ))}
                    {mine.length > 4 && <p className="px-1 text-[11.5px] text-foreground-subtle">+ {mine.length - 4} more — open from the admin panel</p>}
                  </div>
                  {keyOn && info?.key && (
                    <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="m-2 rounded-xl border-l-4 bg-surface px-2.5 py-1.5 text-[11.5px] leading-snug" style={{ borderColor: TONES[i] }}>
                      <b>Trap: </b>
                      {info.key.notes[0]}
                    </motion.p>
                  )}
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {!isPrint && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <SmallButton primary onClick={() => setBoard((b) => !b)} icon={board ? <FiArrowLeft /> : <FiGrid />}>
            {board ? 'Back to brief' : `Show plans${d ? ` (${plans.length})` : ''}`}
          </SmallButton>
          {board && (
            <SmallButton onClick={toggleKey} icon={keyOn ? <FiEyeOff /> : <FiEye />} busy={busy === 'key'} disabled={!canControl}>
              {keyOn ? 'Hide expert check' : 'Show expert check'}
            </SmallButton>
          )}
          {mode !== 'offline' && !canControl && <span className="text-[11px] text-highlight">Log in as admin to show the expert check</span>}
          {error && <span className="text-[11px] font-semibold text-danger">{error}</span>}
        </div>
      )}
    </SlideFrame>
  );
}

const labelOf = (opts: { id: string; label: string }[] | undefined, id: string | undefined) =>
  opts?.find((o) => o.id === id)?.label ?? id ?? '—';

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-surface-muted px-2 py-0.5 font-semibold text-foreground-muted">{children}</span>;
}

function ScoreBadge({ score }: { score: number }) {
  const c = score >= 80 ? C4.good : score >= 50 ? '#C58B2B' : C4.bad;
  return (
    <span className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[12px] font-bold text-white" style={{ background: c }}>
      {score}%
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Full plan                                                           */
/* ------------------------------------------------------------------ */

function PlanZoom({ plan, data, onClose }: { plan: PlanCard; data: ExperimentBuilderData; onClose: () => void }) {
  const ds = data.datasets.find((x) => x.id === plan.dataset);
  const v = plan.values;
  const issueLabels = splitMulti(v.issues).map((id) => ds?.issues.find((i) => i.id === id)?.label ?? id);
  const rows: { check?: string; label: string; value: React.ReactNode }[] = [
    { label: '1 · Problem', value: v.problem },
    { check: 'rows', label: '2 · Rows', value: v.rows },
    { check: 'label', label: '3 · Label', value: ds?.labelOptions.find((o) => o.id === v.label)?.label ?? v.label },
    { check: 'features', label: '3 · Features', value: splitMulti(v.features).join(', ') },
    { check: 'issues', label: '4 · Issues', value: issueLabels.join(' · ') },
    { check: 'prep', label: '5 · Preprocess', value: splitMulti(v.prep).map((id) => labelOf(data.prep, id)).join(' · ') },
    { check: 'split', label: '6 · Split', value: labelOf(data.splits, v.split) },
    { check: 'metric', label: '7 · Metric', value: `${labelOf(data.metrics, v.metric)} — ${v.metricWhy ?? ''}` },
    { label: '8 · Risks', value: splitMulti(v.risks).map((id) => labelOf(data.risks, id)).join(' · ') + (v.interpret ? ` — ${v.interpret}` : '') },
  ];
  return (
    <motion.div
      initial={{ scale: 0.92, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.95, opacity: 0 }}
      onClick={(e) => e.stopPropagation()}
      className="w-[1040px] rounded-3xl bg-surface p-6 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-accent">
            {ds?.label} · {ds?.title}
          </p>
          <h3 className="font-serif text-[28px] font-semibold">{plan.name}</h3>
        </div>
        <div className="flex items-center gap-3">
          {plan.score !== undefined && <ScoreBadge score={plan.score} />}
          <button type="button" onClick={onClose} className="rounded-full border border-border p-1.5" aria-label="Close">
            <FiX className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-3 divide-y divide-border rounded-2xl border border-border">
        {rows.map((r) => {
          const ok = r.check && plan.checks ? plan.checks[r.check] : undefined;
          return (
            <div key={r.label} className="grid grid-cols-[130px_1fr_28px] items-start gap-3 px-4 py-1.5">
              <span className="text-[12px] font-bold uppercase tracking-wider text-foreground-subtle">{r.label}</span>
              <span className="text-[14px] leading-snug">{r.value || '—'}</span>
              <span>{ok === true ? <FiCheck className="h-4 w-4 text-[#2F7D62]" /> : ok === false ? <FiX className="h-4 w-4 text-[#B0574A]" /> : null}</span>
            </div>
          );
        })}
      </div>
      {ds?.key && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {ds.key.notes.map((n) => (
            <p key={n} className="rounded-xl bg-accent-soft/70 px-3.5 py-2 text-[12.5px] leading-snug">
              {n}
            </p>
          ))}
        </div>
      )}
      <p className="mt-2 text-[11px] text-foreground-subtle">Click anywhere outside to close.</p>
    </motion.div>
  );
}
