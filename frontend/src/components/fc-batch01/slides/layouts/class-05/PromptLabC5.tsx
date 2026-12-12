// src/components/fc-batch01/slides/layouts/class-05/PromptLabC5.tsx
'use client';

// Activity 01 · Prompt Lab — every phone picks one option for each of the
// five prompt parts. The slide assembles the “class prompt” from the most
// popular option in each part. With the quality key shown, each part turns
// good / weak / risky and the class prompt gets a score.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiAlertOctagon, FiCheckCircle, FiEye, FiEyeOff, FiMinusCircle, FiUsers } from 'react-icons/fi';
import type { C5PromptLabSlide } from '@/data/fc-batch01/class-05/slide-types';
import { promptData, type PromptQuality } from '@/data/fc-batch01/class-05/live-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { C5, CardLabel, CopyButton } from './C5Kit';
import { PART_COLORS } from './FoundationsC5';
import { cn } from '@/lib/utils';

const Q: Record<PromptQuality, { color: string; label: string; Icon: typeof FiCheckCircle }> = {
  good: { color: C5.good, label: 'Good', Icon: FiCheckCircle },
  weak: { color: '#8A94A3', label: 'Weak', Icon: FiMinusCircle },
  risky: { color: C5.bad, label: 'Risky', Icon: FiAlertOctagon },
};
const SEG = ['#3A5A78', '#C99589', '#B9C3CE'];

export function C5PromptLab({ slide }: { slide: C5PromptLabSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [qrOpen, setQrOpen] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);
  const d = promptData(view);
  const n = d?.submissions ?? 0;
  const keyOn = Boolean(d?.keyRevealed);

  const toggleKey = () => {
    if (slide.live) void run('key', () => activityAdmin(slide.live!.slug, 'reveal', { itemId: '_key', revealed: !keyOn }));
  };

  const rows =
    d?.slots ??
    slide.slots.map((s) => ({ id: s.id, label: s.label, hint: '', top: null as string | null, options: s.options.map((t, i) => ({ id: String(i), text: t, pct: 0, quality: undefined as PromptQuality | undefined, why: undefined as string | undefined })) }));
  const classPrompt = rows
    .map((r) => r.options.find((o) => o.id === r.top)?.text)
    .filter((t): t is string => Boolean(t) && !t!.startsWith('('))
    .join(' ');
  const focused = rows.find((r) => r.id === focus);
  const focusedTop = focused?.options.find((o) => o.id === focused.top);

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-9"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="Pick one option for each of the 5 parts" />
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

      <div className="mt-3 grid grid-cols-[1fr_330px] gap-4">
        <Reveal delay={0.1}>
          <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
            <div className="mb-2 flex items-center justify-between px-1">
              <CardLabel>The class prompt · most-picked option per part</CardLabel>
              <span className="font-mono text-[12px] text-foreground-subtle">
                <FiUsers className="mr-1 inline h-3 w-3" />
                {n}
              </span>
            </div>
            <ol className="space-y-1.5">
              {rows.map((r) => {
                const top = r.options.find((o) => o.id === r.top);
                const q = keyOn && top?.quality ? Q[top.quality] : null;
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      disabled={isPrint || !d}
                      onClick={() => setFocus(focus === r.id ? null : r.id)}
                      className={cn(
                        'flex h-[64px] w-full items-center gap-3 rounded-xl border px-3 text-left transition-colors',
                        focus === r.id ? 'border-accent! bg-accent-soft/40' : 'border-border',
                      )}
                      style={q ? { borderColor: q.color, borderWidth: 2 } : undefined}
                    >
                      <span className="w-[112px] shrink-0 rounded-md px-1.5 py-1 text-center text-[10.5px] font-bold uppercase tracking-wide text-white" style={{ background: PART_COLORS[r.id] ?? C5.primary }}>
                        {r.label}
                      </span>
                      <span className="min-w-0 flex-1">
                        <AnimatePresence mode="wait">
                          <motion.span key={top?.id ?? 'none'} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="line-clamp-2 block text-[14px] leading-snug">
                            {top ? top.text : <span className="italic text-foreground-subtle">{d ? 'Waiting for votes…' : `${r.options.length} options on the phones`}</span>}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                      <span className="flex w-[150px] shrink-0 flex-col gap-1">
                        <span className="flex h-[10px] overflow-hidden rounded-full bg-surface-muted">
                          {r.options.map((o, k) => (
                            <motion.span key={o.id} initial={false} animate={{ width: `${o.pct}%` }} transition={{ duration: 0.5 }} style={{ background: keyOn && o.quality ? Q[o.quality].color : SEG[k] }} />
                          ))}
                        </span>
                        <span className="flex justify-between font-mono text-[10.5px] text-foreground-subtle">
                          {r.options.map((o, k) => (
                            <span key={o.id}>
                              {String.fromCharCode(65 + k)} {o.pct}%
                            </span>
                          ))}
                        </span>
                      </span>
                      {q && (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex w-[62px] shrink-0 items-center gap-1 text-[11.5px] font-bold" style={{ color: q.color }}>
                          <q.Icon className="h-4 w-4" /> {q.label}
                        </motion.span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </Reveal>

        <div className="flex flex-col gap-3">
          <Reveal delay={0.2} from="right">
            <div className="rounded-2xl p-4 text-white shadow-sm" style={{ background: C5.primary }}>
              <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-white/65">Scenario</p>
              <p className="mt-1 text-[15px] leading-snug">{d?.scenario ?? slide.scenario}</p>
            </div>
          </Reveal>
          <Reveal delay={0.3} from="right">
            <div className="h-[186px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <AnimatePresence mode="wait">
                {focused && focusedTop ? (
                  <motion.div key={focused.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <CardLabel>{focused.label} · all options</CardLabel>
                    <ul className="mt-2 space-y-1.5">
                      {focused.options.map((o, k) => (
                        <li key={o.id} className="text-[12px] leading-snug">
                          <b style={{ color: keyOn && o.quality ? Q[o.quality].color : undefined }}>
                            {String.fromCharCode(65 + k)} · {o.pct}%{keyOn && o.quality ? ` · ${Q[o.quality].label}` : ''}
                          </b>{' '}
                          {keyOn && o.why ? o.why : o.text}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ) : keyOn && d?.classScore != null ? (
                  <motion.div key="score" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex h-full flex-col items-center justify-center text-center">
                    <CardLabel>Class prompt quality</CardLabel>
                    <p className="mt-1 font-serif text-[54px] font-semibold leading-none" style={{ color: d.classScore >= 80 ? C5.good : d.classScore >= 40 ? C5.warn : C5.bad }}>
                      {d.classScore}%
                    </p>
                    <p className="mt-1 text-[12.5px] text-foreground-muted">of the five parts are “good”. Click a part to see why.</p>
                  </motion.div>
                ) : (
                  <motion.div key="help" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <CardLabel>How it works</CardLabel>
                    <ol className="mt-2 space-y-1.5 text-[13px] leading-snug text-foreground-muted">
                      <li>1 · Everyone picks A, B or C for each part.</li>
                      <li>2 · The most-picked option builds the class prompt.</li>
                      <li>3 · Show the quality key — which parts are good, weak or risky?</li>
                      <li>4 · Copy the prompt and run it live.</li>
                    </ol>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
          {!isPrint && (
            <div className="flex flex-wrap items-center gap-2">
              {mode !== 'offline' && canControl && (
                <SmallButton primary onClick={toggleKey} icon={keyOn ? <FiEyeOff /> : <FiEye />} busy={busy === 'key'}>
                  {keyOn ? 'Hide quality key' : 'Show quality key'}
                </SmallButton>
              )}
              {classPrompt && <CopyButton text={classPrompt} label="Copy class prompt" />}
              {mode !== 'offline' && !canControl && <span className="text-[11px] text-highlight">Log in as admin to show the key</span>}
              {error && <span className="text-[11px] font-semibold text-danger">{error}</span>}
            </div>
          )}
        </div>
      </div>
    </SlideFrame>
  );
}
