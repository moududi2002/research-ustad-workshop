// src/components/fc-batch01/slides/layouts/class-05/WorkflowC5.tsx
'use client';

// Activity 03 · Build an AI-assisted research workflow — generic
// group-form kind. Groups submit a structured worksheet from one phone.
// “Brief” shows the task; “Board” shows one card per group and, on the
// right, which tool groups chose at each stage. Click a card to zoom.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertTriangle, FiCheckSquare, FiExternalLink, FiGrid, FiList, FiUsers, FiX } from 'react-icons/fi';
import type { C5WorkflowSlide } from '@/data/fc-batch01/class-05/slide-types';
import { formData, linkHref, splitMulti, type GroupFormData, type GroupFormField } from '@/data/fc-batch01/class-05/live-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { useSlideLive } from '../activities/useSlideLive';
import { C5, CardLabel } from './C5Kit';
import { cn } from '@/lib/utils';

type Entry = GroupFormData['entries'][number];

const STAGES: { field: string; name: string }[] = [
  { field: 'toolIdea', name: 'Idea' },
  { field: 'toolSearch', name: 'Discover' },
  { field: 'toolEvidence', name: 'Evidence' },
  { field: 'toolConnected', name: 'Connect' },
  { field: 'toolReading', name: 'Read' },
  { field: 'toolWriting', name: 'Write' },
];

const optionLabel = (fields: GroupFormField[], fieldId: string, v: string | undefined) => {
  const f = fields.find((x) => x.id === fieldId);
  if (!f || (f.type !== 'choice' && f.type !== 'multi')) return v ?? '';
  return f.options.find((o) => o.id === v)?.label ?? v ?? '';
};

export function C5Workflow({ slide }: { slide: C5WorkflowSlide }) {
  const { isPrint, view, mode, offsetMs, joinUrl } = useSlideLive(slide.live);
  const [qrOpen, setQrOpen] = useState(false);
  const [tab, setTab] = useState<'brief' | 'board' | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const d = formData(view);
  const entries = d?.entries ?? [];
  const showBoard = !isPrint && (tab ?? (entries.length ? 'board' : 'brief')) === 'board';
  const zoomed = entries.find((e) => e.id === zoom);

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="One phone per group — fill in your workflow" />
            </StageOverlay>
          )}
          {zoomed && d && (
            <StageOverlay onClose={() => setZoom(null)}>
              <EntryZoom entry={zoomed} data={d} onClose={() => setZoom(null)} />
            </StageOverlay>
          )}
        </AnimatePresence>
      }
    >
      <ActivityHeader
        activity={slide.activity}
        of={3}
        title={slide.title}
        instruction={slide.instruction}
        minutes={slide.minutes}
        status={slide.live && !isPrint ? <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} /> : undefined}
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} /> : undefined}
      />

      <div className="mt-3 grid grid-cols-[1fr_300px] gap-4">
        <div className="min-w-0">
          {!isPrint && (
            <div className="mb-2 flex items-center gap-2">
              <div className="flex rounded-full bg-surface-muted p-1 text-[12.5px] font-semibold">
                {(
                  [
                    ['brief', 'Brief', FiList],
                    ['board', `Board · ${entries.length}`, FiGrid],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={cn('inline-flex items-center gap-1.5 rounded-full px-3.5 py-1', (showBoard ? 'board' : 'brief') === id ? 'bg-accent text-white' : 'text-foreground-muted')}
                  >
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </button>
                ))}
              </div>
              <span className="truncate text-[12px] text-foreground-subtle">Topic: {slide.topic}</span>
            </div>
          )}
          <AnimatePresence mode="wait">
            {showBoard ? (
              <motion.div key="board" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {entries.length ? (
                  <div className="grid max-h-[402px] grid-cols-3 gap-2.5 overflow-auto pr-1">
                    {entries.map((e, i) => (
                      <EntryCard key={e.id} entry={e} data={d!} index={i} onOpen={() => setZoom(e.id)} />
                    ))}
                  </div>
                ) : (
                  <div className="flex h-[402px] items-center justify-center rounded-2xl border-2 border-dashed border-border text-[15px] text-foreground-subtle">
                    Group workflows will appear here as they are submitted.
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div key="brief" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-[1.1fr_1fr] gap-3">
                <Reveal delay={0.1}>
                  <div className="h-[402px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
                    <CardLabel>Your tasks</CardLabel>
                    <ol className="mt-2.5 space-y-2">
                      {slide.tasks.map((t, i) => (
                        <li key={t} className="flex items-start gap-2.5 text-[14.5px] leading-snug">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11.5px] font-bold text-white" style={{ background: i % 2 ? C5.secondary : C5.primary }}>
                            {i + 1}
                          </span>
                          {t}
                        </li>
                      ))}
                    </ol>
                  </div>
                </Reveal>
                <Reveal delay={0.2}>
                  <div className="flex h-[402px] flex-col rounded-2xl p-4 text-white shadow-sm" style={{ background: C5.primary }}>
                    <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/65">Discuss in your group</p>
                    <ol className="mt-2.5 space-y-2.5">
                      {slide.discussion.map((q, i) => (
                        <li key={q} className="flex gap-2.5 text-[14.5px] leading-snug">
                          <span className="font-mono font-bold text-[#E9C7BE]">Q{i + 1}</span>
                          {q}
                        </li>
                      ))}
                    </ol>
                    <p className="mt-auto rounded-xl bg-white/12 px-3 py-2 text-[13px] font-semibold leading-snug">
                      Present a workflow backed by verified sources — every paper with its DOI or link.
                    </p>
                  </div>
                </Reveal>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-col gap-3">
          <Reveal delay={0.25} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <div className="flex items-center justify-between">
                <CardLabel>Tools groups chose</CardLabel>
                <span className="font-mono text-[12px] text-foreground-subtle">
                  <FiUsers className="mr-1 inline h-3 w-3" />
                  {entries.length}
                </span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {STAGES.map((s) => {
                  const counts = d?.counts[s.field] ?? {};
                  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
                  const pct = best && entries.length ? Math.round((best[1] / entries.length) * 100) : 0;
                  return (
                    <li key={s.field} className="flex items-center gap-2">
                      <span className="w-[62px] shrink-0 text-[11.5px] font-bold uppercase tracking-wider text-foreground-subtle">{s.name}</span>
                      <span className="relative h-[26px] flex-1 overflow-hidden rounded-lg bg-surface-muted">
                        <motion.span className="absolute inset-y-0 left-0 rounded-lg bg-[#C99589]/45" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
                        <span className="relative flex h-full items-center justify-between px-2 text-[12px]">
                          <span className="truncate font-semibold">{best && best[1] > 0 && d ? optionLabel(d.fields, s.field, best[0]) : '—'}</span>
                          {pct > 0 && <span className="font-mono font-bold">{pct}%</span>}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.35} from="right">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <CardLabel>Timing</CardLabel>
              <ul className="mt-2 space-y-1">
                {slide.phases.map((p) => (
                  <li key={p.name} className="flex items-center justify-between text-[13.5px]">
                    <span>{p.name}</span>
                    <span className="font-mono font-bold text-accent">{p.minutes} min</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </SlideFrame>
  );
}

function EntryCard({ entry, data, index, onOpen }: { entry: Entry; data: GroupFormData; index: number; onOpen: () => void }) {
  const v = entry.values;
  const checks = splitMulti(v.verified).length;
  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: Math.min(index, 6) * 0.04 }}
      onClick={onOpen}
      className="flex h-[196px] flex-col rounded-2xl border border-border bg-surface p-3 text-left shadow-sm hover:border-accent!"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-[14.5px] font-bold">{v[data.titleField]}</span>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#2F7D62]/12 px-2 py-0.5 text-[11px] font-bold text-[#2F7D62]">
          <FiCheckSquare className="h-3 w-3" /> {checks}
        </span>
      </span>
      <span className="mt-1 line-clamp-3 text-[12.5px] leading-snug text-foreground-muted">{v.question}</span>
      <span className="mt-1.5 space-y-0.5">
        {['1', '2'].map((k) => (
          <span key={k} className="flex items-center gap-1 text-[11.5px] leading-tight">
            <FiExternalLink className="h-3 w-3 shrink-0 text-accent" />
            <span className="truncate">{v[`paper${k}`]}</span>
          </span>
        ))}
      </span>
      <span className="mt-auto flex items-start gap-1 rounded-lg bg-[#B0574A]/8 px-2 py-1 text-[11.5px] leading-snug">
        <FiAlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[#B0574A]" />
        <span className="line-clamp-2">{v.wrong}</span>
      </span>
    </motion.button>
  );
}

function EntryZoom({ entry, data, onClose }: { entry: Entry; data: GroupFormData; onClose: () => void }) {
  const v = entry.values;
  const textOf = (f: GroupFormField) => {
    const raw = v[f.id];
    if (!raw) return '—';
    if (f.type === 'choice') return optionLabel(data.fields, f.id, raw);
    if (f.type === 'multi') return splitMulti(raw).map((x) => optionLabel(data.fields, f.id, x)).join(' · ');
    return raw;
  };
  const fields = data.fields.filter((f) => f.id !== data.titleField);
  return (
    <motion.div
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.94, opacity: 0 }}
      onClick={(e) => e.stopPropagation()}
      className="relative max-h-[640px] w-[1020px] overflow-auto rounded-3xl bg-surface p-6 shadow-2xl"
    >
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-full p-2 text-foreground-subtle hover:bg-surface-muted">
        <FiX className="h-5 w-5" />
      </button>
      <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-highlight">Group workflow</p>
      <h3 className="font-serif text-[30px] font-semibold">{v[data.titleField]}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
        {fields.map((f) => {
          const href = f.type === 'link' ? linkHref(v[f.id]) : undefined;
          const wide = f.id === 'question' || f.id === 'gap' || f.id === 'wrong' || f.id === 'verified';
          return (
            <div key={f.id} className={cn('rounded-xl bg-surface-muted/60 px-3 py-1.5', wide && 'col-span-2')}>
              <dt className="text-[10.5px] font-bold uppercase tracking-wider text-foreground-subtle">{f.label}</dt>
              <dd className="text-[14.5px] leading-snug">
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-accent hover:underline">
                    {v[f.id]} <FiExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  textOf(f)
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </motion.div>
  );
}
