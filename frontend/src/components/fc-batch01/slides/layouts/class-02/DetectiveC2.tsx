// src/components/fc-batch01/slides/layouts/class-02/DetectiveC2.tsx
'use client';

// Activity 03 · "Become a Research Detective"
//  - C2PaperPack: the three real papers (limitations hidden until revealed,
//    so groups have to find them in the papers themselves)
//  - C2Detective: live, admin-controlled group submissions. Every limitation
//    and gap must cite at least one paper; the presenter checks the evidence
//    and marks it on the board.

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiAward,
  FiBookOpen,
  FiCheckCircle,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiKey,
  FiLayers,
  FiSearch,
  FiShield,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import type { C2DetectiveSlide, C2PaperPackSlide } from '@/data/fc-batch01/class-02/slide-types';
import type { GapCardView } from '@/data/fc-batch01/live/activity-types';
import SlideFrame from '../../primitives/SlideFrame';
import Reveal from '../../primitives/Reveal';
import ActivityHeader from '../../primitives/ActivityHeader';
import { useIsPrint } from '../../primitives/DeckMode';
import { LiveStatusPill, QrBadge, QrBig, StageOverlay, StatTrio } from '../../../live/PresenterKit';
import { activityAdmin, usePresenterAction } from '@/lib/fc-batch01/activity-client';
import { useGroupShared } from '@/lib/fc-batch01/group-client';
import { useSlideLive } from '../activities/useSlideLive';
import { SmallButton } from '../activities/Activity1Slide';
import { cn } from '@/lib/utils';
import GroupDetectiveC2 from './GroupDetectiveC2';

export const PAPER_COLORS: Record<string, string> = { P1: '#0f766e', P2: '#d97706', P3: '#4f46e5' };
const pc = (id: string) => PAPER_COLORS[id] ?? '#57534e';

/* ------------------------------------------------------------------ */
/* Paper pack                                                          */
/* ------------------------------------------------------------------ */

export function C2PaperPack({ slide }: { slide: C2PaperPackSlide }) {
  const isPrint = useIsPrint();
  const [shown, setShown] = useState<boolean[]>(() => slide.papers.map(() => false));

  return (
    <SlideFrame
      eyebrow={slide.eyebrow}
      title={slide.title}
      aside={
        <Reveal delay={0.1} from="right">
          <div className="mb-1 rounded-xl border border-accent/30! bg-accent-soft/60 px-3.5 py-2 text-right">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent">Research area</p>
            <p className="text-[14px] font-bold">{slide.area}</p>
          </div>
        </Reveal>
      }
    >
      <Reveal>
        <p className="text-[15px] text-foreground-muted">{slide.intro}</p>
      </Reveal>
      <div className="mt-3 grid grid-cols-3 gap-3.5">
        {slide.papers.map((p, i) => {
          const lim = isPrint || shown[i];
          return (
            <Reveal key={p.id} delay={0.1 + i * 0.12} from="scale">
              <article className="flex h-[452px] flex-col rounded-2xl border border-border bg-surface shadow-sm">
                <div className="rounded-t-2xl px-4 py-2.5 text-white" style={{ background: pc(p.id) }}>
                  <div className="flex items-center justify-between">
                    <span className="mr-auto font-mono text-[13px] font-bold">{p.id}</span>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold hover:bg-white/30"
                    >
                      Open DOI <FiExternalLink className="h-3 w-3" />
                    </a>
                    {(p.pdf || p.freeCopy) && (
                      <a
                        href={p.pdf ? `${p.pdf.base}.pdf` : p.freeCopy!.read}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold hover:bg-white/30"
                      >
                        {p.pdf ? 'PDF' : 'Full text'} <FiBookOpen className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <p className="mt-0.5 text-[15px] font-bold leading-tight">{p.short}</p>
                  <p className="text-[11.5px] text-white/80">{p.venue}</p>
                </div>
                <div className="flex min-h-0 flex-1 flex-col px-4 py-2.5">
                  <p className="line-clamp-2 text-[12.5px] font-semibold italic leading-snug text-foreground">“{p.title}”</p>
                  <dl className="mt-2 space-y-1.5 text-[12px] leading-snug">
                    {(
                      [
                        ['Aim', p.objective],
                        ['Method', p.method],
                        ['Data', p.data],
                        ['Found', p.findings],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[58px_1fr] gap-1.5">
                        <dt className="font-bold uppercase tracking-wide text-foreground-subtle">{k}</dt>
                        <dd className="text-foreground-muted">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-auto pt-2">
                    {lim ? (
                      <motion.div
                        initial={isPrint ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl px-3 py-2"
                        style={{ background: `${pc(p.id)}12` }}
                      >
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color: pc(p.id) }}>
                          Limitations stated by the authors
                        </p>
                        <ul className="mt-1 space-y-0.5">
                          {p.limitations.map((l) => (
                            <li key={l} className="text-[11.5px] leading-snug text-foreground-muted">
                              • {l}
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShown((s) => s.map((v, j) => (j === i ? true : v)))}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2.5 text-[12.5px] font-semibold text-foreground-subtle hover:border-accent! hover:text-accent"
                      >
                        <FiSearch className="h-3.5 w-3.5" /> Limitations — find them in the paper (click to reveal)
                      </button>
                    )}
                  </div>
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
      <Reveal delay={0.5}>
        <p className="mt-2.5 text-[11.5px] italic text-foreground-subtle">{slide.note}</p>
      </Reveal>
    </SlideFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Research Detective (live)                                           */
/* ------------------------------------------------------------------ */

// With Group mode on (Classroom Management) the slide runs the virtual groups;
// off, in print, or without the server it is the one-form-per-group activity.
export function C2Detective({ slide }: { slide: C2DetectiveSlide }) {
  const isPrint = useIsPrint();
  const { shared, apply, offset } = useGroupShared(slide.live?.slug ?? '', Boolean(slide.live) && !isPrint);
  if (shared?.enabled) return <GroupDetectiveC2 slide={slide} shared={shared} apply={apply} offsetMs={offset} />;
  return <SimpleDetective slide={slide} />;
}

function SimpleDetective({ slide }: { slide: C2DetectiveSlide }) {
  const { isPrint, view, mode, offsetMs, canControl, joinUrl } = useSlideLive(slide.live);
  const { busy, error, run } = usePresenterAction();
  const [qrOpen, setQrOpen] = useState(false);
  const [board, setBoard] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [keyOpen, setKeyOpen] = useState(false);

  const cards = view?.gap?.cards ?? [];
  const fields = view?.gap?.fields ?? [];
  const zoomed = cards.find((c) => c.id === zoom) ?? null;
  const keyOnPhones = view?.revealed.includes('_key') ?? false;

  const verify = (c: GapCardView) =>
    slide.live && run(`v-${c.id}`, () => activityAdmin(slide.live!.slug, 'reveal', { itemId: c.id, revealed: !c.verified }));

  return (
    <SlideFrame
      noHeader
      bodyClassName="pt-10"
      overlay={
        <AnimatePresence>
          {qrOpen && joinUrl && (
            <StageOverlay key="qr" onClose={() => setQrOpen(false)}>
              <QrBig url={joinUrl} note="One phone per group submits the analysis" />
            </StageOverlay>
          )}
          {zoomed && (
            <StageOverlay key="zoom" onClose={() => setZoom(null)}>
              <ZoomCard
                card={zoomed}
                fields={fields}
                canControl={canControl}
                busy={busy === `v-${zoomed.id}`}
                onVerify={() => verify(zoomed)}
                onClose={() => setZoom(null)}
              />
            </StageOverlay>
          )}
          {keyOpen && (
            <StageOverlay key="key" onClose={() => setKeyOpen(false)}>
              <AnswerKey
                items={slide.modelAnswer}
                canControl={canControl && mode !== 'offline'}
                onPhones={keyOnPhones}
                busy={busy === 'key'}
                onSend={() => slide.live && run('key', () => activityAdmin(slide.live!.slug, 'reveal', { itemId: '_key', revealed: !keyOnPhones }))}
                onClose={() => setKeyOpen(false)}
              />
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
        status={slide.live && !isPrint ? <LiveStatusPill status={mode} endsAt={view?.windowEndsAt} offsetMs={offsetMs} /> : undefined}
        aside={slide.live ? <QrBadge url={joinUrl} onOpen={() => setQrOpen(true)} disabled={isPrint} label="Scan · one per group" /> : undefined}
      />

      <div className="relative mt-4 h-[392px] [perspective:1600px]">
        <motion.div
          initial={false}
          animate={{ rotateY: board && !isPrint ? 180 : 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative h-full w-full [transform-style:preserve-3d]"
        >
          {/* ---------- front: brief ---------- */}
          <div className="absolute inset-0 grid grid-cols-[1fr_1fr_330px] gap-3.5 [backface-visibility:hidden]">
            <Reveal delay={0.15}>
              <div className="h-[392px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-accent">
                  <FiLayers className="h-3.5 w-3.5" /> Timeline
                </p>
                <ol className="relative mt-3 space-y-3 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-0.5 before:bg-accent/20">
                  {slide.steps.map((s, i) => (
                    <li key={s.label} className="relative flex items-center gap-3">
                      <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-white">{i + 1}</span>
                      <span className="flex-1 text-[14px] font-semibold leading-snug">{s.label}</span>
                      <span className="rounded-full bg-highlight/10 px-2 py-0.5 font-mono text-[12px] font-bold text-highlight">{s.minutes}′</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 rounded-xl border-2 border-danger/40! bg-danger/[0.04] px-3.5 py-3">
                  <p className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-danger">
                    <FiShield className="h-3.5 w-3.5" /> The detective’s rule
                  </p>
                  <p className="mt-1 text-[14px] font-semibold leading-snug">{slide.rule}</p>
                  <div className="mt-2 flex gap-1.5">
                    {slide.papers.map((p) => (
                      <span key={p.id} className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: pc(p.id) }}>
                        {p.id} · {p.short.split(/[ &]/)[0]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.25}>
              <div className="h-[392px] rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-accent">
                  <FiBookOpen className="h-3.5 w-3.5" /> Your analysis (on the phone)
                </p>
                <ul className="mt-2.5 grid grid-cols-1 gap-1.5">
                  {[
                    ['Broad area', false],
                    ['What the papers studied', false],
                    ['Common methods & data', false],
                    ['Key findings', false],
                    ['Limitations', true],
                    ['Potential gap', true],
                    ['How you’ll check it is still open', false],
                    ['Proposed topic + why it matters', false],
                  ].map(([t, ev]) => (
                    <li
                      key={t as string}
                      className={cn(
                        'flex items-center justify-between rounded-lg px-3 py-1.5 text-[13px] font-medium',
                        ev ? 'bg-highlight/10 text-foreground' : 'bg-surface-muted/70 text-foreground-muted',
                      )}
                    >
                      {t}
                      {ev && <span className="text-[10.5px] font-bold uppercase tracking-wider text-highlight">+ evidence</span>}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.35} from="right">
              <div className="flex h-[392px] flex-col rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-accent">
                  <FiUsers className="h-3.5 w-3.5" /> Group presentation
                </p>
                <ul className="mt-2 space-y-1.5">
                  {slide.present.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-[13.5px] leading-snug text-foreground-muted">
                      <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> {p}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 rounded-xl bg-accent-soft px-3 py-2 text-[13px] leading-snug">
                  <strong className="text-accent">Instructor · </strong>
                  {slide.instructorRole}
                </p>
                {view && (
                  <div className="mt-auto">
                    <StatTrio joined={view.stats.joined} submitted={view.stats.submitted} pending={view.stats.pending} size="sm" />
                  </div>
                )}
              </div>
            </Reveal>
          </div>

          {/* ---------- back: live board ---------- */}
          {!isPrint && (
            <div className="absolute inset-0 rounded-2xl border border-border bg-surface-muted/60 p-3.5 [backface-visibility:hidden] [transform:rotateY(180deg)]">
              {cards.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-[15px] text-foreground-muted">
                  <FiSearch className="mb-3 h-8 w-8 text-foreground-subtle" />
                  {mode === 'offline'
                    ? 'Offline — group analyses appear here when the live server is reachable.'
                    : mode === 'idle'
                      ? 'Waiting for the admin to start the activity.'
                      : 'No analyses yet — the first group card will slide in here.'}
                </div>
              ) : (
                <div className="grid h-full auto-rows-[118px] grid-cols-4 gap-2.5 overflow-y-auto pr-1">
                  <AnimatePresence>
                    {cards.map((c, i) => (
                      <motion.button
                        key={c.id}
                        type="button"
                        layout
                        initial={{ opacity: 0, y: 30, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: 'spring', stiffness: 240, damping: 22, delay: Math.min(i * 0.04, 0.4) }}
                        onClick={() => setZoom(c.id)}
                        className={cn(
                          'relative flex flex-col rounded-xl border bg-surface p-3 text-left shadow-sm transition-shadow hover:shadow-md',
                          c.verified ? 'border-accent! ring-2 ring-accent/20' : 'border-border',
                        )}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13.5px] font-bold">{c.name}</span>
                          {c.verified && <FiAward className="h-4 w-4 shrink-0 text-accent" aria-label="Evidence checked" />}
                        </span>
                        <span className="mt-1 line-clamp-2 text-[12px] leading-snug text-foreground-muted">
                          <b className="text-foreground">Gap:</b> {c.values.gap}
                        </span>
                        <span className="mt-auto flex items-center gap-1">
                          {(c.values.gap__ev ?? '').split(',').filter(Boolean).map((id) => (
                            <span key={id} className="rounded-full px-1.5 text-[10.5px] font-bold text-white" style={{ background: pc(id) }}>
                              {id}
                            </span>
                          ))}
                          <span className="ml-auto text-[10.5px] text-foreground-subtle">click to open</span>
                        </span>
                      </motion.button>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>

      {!isPrint && (
        <div className="mt-2.5 flex items-center justify-between">
          <p className="text-[13px] text-foreground-subtle">
            {view ? (
              <>
                <span className="font-mono font-semibold text-foreground">{cards.length}</span> group analyses ·{' '}
                <span className="font-mono font-semibold text-foreground">{cards.filter((c) => c.verified).length}</span> evidence checked
              </>
            ) : (
              'Live board needs the server — the brief works offline'
            )}
            {mode !== 'offline' && !canControl && <span className="ml-2 text-highlight">· log in as admin here to mark evidence</span>}
            {error && <span className="ml-2 font-semibold text-danger">· {error}</span>}
          </p>
          <div className="flex gap-2">
            <SmallButton onClick={() => setKeyOpen(true)} icon={<FiKey />}>
              Answer key
            </SmallButton>
            <SmallButton primary onClick={() => setBoard((b) => !b)} icon={board ? <FiEyeOff /> : <FiEye />}>
              {board ? 'Back to brief' : 'Show responses'}
            </SmallButton>
          </div>
        </div>
      )}
    </SlideFrame>
  );
}

export function EvidenceChips({ ids }: { ids: string }) {
  const list = ids.split(',').filter(Boolean);
  if (!list.length) return null;
  return (
    <span className="ml-2 inline-flex gap-1 align-middle">
      {list.map((id) => (
        <span key={id} className="rounded-full px-1.5 py-px text-[10.5px] font-bold text-white" style={{ background: pc(id) }}>
          {id}
        </span>
      ))}
    </span>
  );
}

export function ZoomCard({
  card,
  fields,
  mainField = 'gap',
  title = 'Group analysis',
  verify = 'Mark evidence checked',
  verified = 'Evidence checked',
  canControl,
  busy,
  onVerify,
  onClose,
}: {
  card: Pick<GapCardView, 'name' | 'values' | 'verified'>;
  fields: { key: string; label: string; evidence?: boolean }[];
  /** shown large */
  mainField?: string;
  title?: string;
  verify?: string;
  verified?: string;
  canControl: boolean;
  busy: boolean;
  onVerify: () => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ scale: 0.6, opacity: 0, rotateX: 25 }}
      animate={{ scale: 1, opacity: 1, rotateX: 0 }}
      exit={{ scale: 0.8, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24 }}
      className="flex max-h-[660px] w-[1060px] flex-col rounded-3xl border border-border bg-surface p-6 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-accent">{title}</p>
          <h3 className="mt-1 font-serif text-[30px] leading-tight">{card.name}</h3>
        </div>
        <div className="flex items-center gap-2">
          {canControl ? (
            <button
              type="button"
              onClick={onVerify}
              disabled={busy}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors',
                card.verified ? 'bg-accent text-white' : 'border border-accent/50! text-accent hover:bg-accent-soft',
              )}
            >
              <FiAward className="h-4 w-4" /> {card.verified ? `${verified} ✓` : verify}
            </button>
          ) : (
            card.verified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white">
                <FiAward className="h-4 w-4" /> {verified}
              </span>
            )
          )}
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full border border-border p-2 text-foreground-muted hover:text-foreground">
            <FiX className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-4 grid min-h-0 flex-1 grid-cols-2 gap-x-5 gap-y-2.5 overflow-y-auto pr-1">
        {fields.map((f) => (
          <div
            key={f.key}
            className={cn(
              'rounded-xl px-3.5 py-2.5',
              f.key === mainField ? 'col-span-2 border-2 border-highlight/50! bg-highlight/[0.07]' : f.evidence ? 'bg-highlight/[0.05]' : 'bg-surface-muted/70',
            )}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-subtle">
              {f.label}
              {f.evidence && <EvidenceChips ids={card.values[`${f.key}__ev`] ?? ''} />}
            </p>
            <p className={cn('mt-0.5 leading-snug', f.key === mainField ? 'font-serif text-[19px]' : 'text-[14px]')}>{card.values[f.key]}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

export function AnswerKey({
  items,
  canControl,
  onPhones,
  busy,
  onSend,
  onClose,
}: {
  items: { gap: string; type: string; evidence: string }[];
  canControl: boolean;
  onPhones: boolean;
  busy: boolean;
  onSend: () => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 20, opacity: 0 }}
      className="w-[1060px] rounded-3xl border border-border bg-surface p-6 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-highlight">
            <FiKey className="h-3.5 w-3.5" /> Instructor’s answer key
          </p>
          <h3 className="mt-1 font-serif text-[28px] leading-tight">Gaps the evidence supports</h3>
        </div>
        <div className="flex items-center gap-2">
          {canControl && (
            <button
              type="button"
              onClick={onSend}
              disabled={busy}
              className={cn(
                'rounded-full px-4 py-2 text-[13px] font-semibold',
                onPhones ? 'bg-accent text-white' : 'border border-accent/50! text-accent hover:bg-accent-soft',
              )}
            >
              {onPhones ? 'Shown on phones ✓' : 'Send to phones'}
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full border border-border p-2 text-foreground-muted hover:text-foreground">
            <FiX className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {items.map((m, i) => (
          <motion.div
            key={m.gap}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.1 }}
            className="rounded-2xl border border-border bg-background p-4"
          >
            <span className="rounded-full bg-highlight/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-highlight">{m.type}</span>
            <p className="mt-2 text-[16px] font-bold leading-snug">{m.gap}</p>
            <p className="mt-1 text-[13px] leading-snug text-foreground-muted">
              <b className="text-foreground">Evidence: </b>
              {m.evidence}
            </p>
          </motion.div>
        ))}
      </div>
      <p className="mt-3 text-[12.5px] italic text-foreground-subtle">
        Other gaps are fine if the group can point to the paper and section that supports them.
      </p>
    </motion.div>
  );
}
