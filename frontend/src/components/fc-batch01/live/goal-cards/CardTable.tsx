// src/components/fc-batch01/live/goal-cards/CardTable.tsx
'use client';

// Face-down research-goal cards laid out like a card game.
//  • ROWS × COLS slots; new cards fill the first empty slot, otherwise
//    they go on top of the smallest pile (the 17th lands on #1 in a 4×4).
//  • Drag the top card of any pile (mouse or touch) and drop it on any
//    slot — it snaps onto that pile. Free placement is not allowed.
//  • Click a card → it flies to the centre and flips open.
//  • Random pick → opens a random card (unopened ones first).

import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi';
import type { GoalCardView } from '@/data/fc-batch01/live/activity-types';
import { GoalCardBack, GoalCardFace } from './GoalCardFace';
import { STAGE_W } from '../../slides/primitives/SlideFrame';
import { cn } from '@/lib/utils';

export const TABLE_COLS = 4;
export const TABLE_ROWS = 4;
const SLOTS = TABLE_COLS * TABLE_ROWS;

const CARD_W = 252;
const CARD_H = 104;
const GAP_X = 24;
const GAP_Y = 22;
export const TABLE_W = TABLE_COLS * CARD_W + (TABLE_COLS - 1) * GAP_X;
export const TABLE_H = TABLE_ROWS * CARD_H + (TABLE_ROWS - 1) * GAP_Y;

type Placement = { slot: number; z: number };

const slotXY = (slot: number) => ({
  x: (slot % TABLE_COLS) * (CARD_W + GAP_X),
  y: Math.floor(slot / TABLE_COLS) * (CARD_H + GAP_Y),
});

/** Piles from fixed placements + automatic placement of new cards. */
function buildPiles(cards: GoalCardView[], placed: Record<string, Placement>) {
  const piles: { id: string; z: number }[][] = Array.from({ length: SLOTS }, () => []);
  const present = new Set(cards.map((c) => c.id));
  let maxZ = 0;
  for (const [id, p] of Object.entries(placed)) {
    if (!present.has(id)) continue;
    piles[p.slot].push({ id, z: p.z });
    maxZ = Math.max(maxZ, p.z);
  }
  piles.forEach((p) => p.sort((a, b) => a.z - b.z));
  for (const c of cards) {
    if (placed[c.id]) continue;
    // first empty slot, else the smallest pile (lowest index on ties)
    let target = piles.findIndex((p) => p.length === 0);
    if (target < 0) {
      target = 0;
      piles.forEach((p, i) => {
        if (p.length < piles[target].length) target = i;
      });
    }
    piles[target].push({ id: c.id, z: ++maxZ });
  }
  return piles.map((p) => p.map((e) => e.id));
}

export default function CardTable({
  slug,
  cards,
  seen,
  onOpen,
}: {
  slug: string;
  cards: GoalCardView[];
  seen: Set<string>;
  onOpen: (id: string) => void;
}) {
  const storeKey = `fc-batch01:cards-layout:${slug}`;
  const [placed, setPlaced] = useState<Record<string, Placement>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(sessionStorage.getItem(storeKey) ?? '{}');
    } catch {
      return {};
    }
  });
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; over: number | null } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);

  const piles = useMemo(() => buildPiles(cards, placed), [cards, placed]);
  const number = useMemo(() => new Map(cards.map((c, i) => [c.id, i + 1])), [cards]);

  const save = (next: Record<string, Placement>) => {
    setPlaced(next);
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  /** Freeze every pile as it is now, then put `id` on top of `slot`. */
  const moveTo = (id: string, slot: number) => {
    const next: Record<string, Placement> = {};
    let z = 0;
    piles.forEach((pile, s) => pile.forEach((cid) => (next[cid] = { slot: s, z: ++z })));
    next[id] = { slot, z: ++z };
    save(next);
  };

  const scale = () => {
    const el = tableRef.current;
    if (!el) return 1;
    const frame = el.closest('[data-fc-stage]') as HTMLElement | null;
    return frame ? frame.getBoundingClientRect().width / STAGE_W : 1;
  };

  const slotAt = (clientX: number, clientY: number) => {
    const el = tableRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const s = scale();
    const x = (clientX - r.left) / s;
    const y = (clientY - r.top) / s;
    const col = Math.floor((x + GAP_X / 2) / (CARD_W + GAP_X));
    const row = Math.floor((y + GAP_Y / 2) / (CARD_H + GAP_Y));
    if (col < 0 || row < 0 || col >= TABLE_COLS || row >= TABLE_ROWS) return null;
    return row * TABLE_COLS + col;
  };

  const onDown = (e: React.PointerEvent, id: string) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    press.current = { id, x: e.clientX, y: e.clientY, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p) return;
    const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
    if (!p.moved && dist < 6) return;
    p.moved = true;
    const s = scale();
    setDrag({ id: p.id, dx: (e.clientX - p.x) / s, dy: (e.clientY - p.y) / s, over: slotAt(e.clientX, e.clientY) });
  };
  const onUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    if (!p.moved) {
      onOpen(p.id);
      return;
    }
    const target = slotAt(e.clientX, e.clientY);
    const from = piles.findIndex((pile) => pile.includes(p.id));
    if (target !== null && target !== from) moveTo(p.id, target);
    setDrag(null);
  };

  return (
    <div ref={tableRef} className="relative" style={{ width: TABLE_W, height: TABLE_H }}>
        {/* slot outlines */}
        {Array.from({ length: SLOTS }, (_, s) => {
          const { x, y } = slotXY(s);
          return (
            <div
              key={s}
              className={cn(
                'absolute rounded-2xl border-2 border-dashed transition-colors',
                drag?.over === s ? 'border-highlight! bg-highlight/10' : 'border-border/70',
              )}
              style={{ left: x, top: y, width: CARD_W, height: CARD_H }}
            />
          );
        })}

        {/* piles */}
        {piles.map((pile, s) =>
          pile.map((id, depth) => {
            const isTop = depth === pile.length - 1;
            // top card = layer 0; the 3 cards under it peek out down-left
            const layer = Math.max(depth - (pile.length - 1), -3);
            const visible = depth >= pile.length - 4;
            const { x, y } = slotXY(s);
            const off = layer * -4;
            const dragging = drag?.id === id;
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: y - 30, x, rotate: -6, scale: 0.9 }}
                animate={{
                  opacity: visible ? 1 : 0,
                  x: x - off + (dragging ? drag.dx : 0),
                  y: y + off + (dragging ? drag.dy : 0),
                  rotate: dragging ? 3 : 0,
                  scale: dragging ? 1.05 : 1,
                }}
                transition={dragging ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 26 }}
                className={cn(
                  'absolute left-0 top-0 touch-none select-none',
                  isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none',
                )}
                style={{ width: CARD_W, height: CARD_H, zIndex: dragging ? 50 : depth + 1 }}
                onPointerDown={isTop ? (e) => onDown(e, id) : undefined}
                onPointerMove={isTop ? onMove : undefined}
                onPointerUp={isTop ? onUp : undefined}
                onPointerCancel={() => {
                  press.current = null;
                  setDrag(null);
                }}
              >
                <GoalCardBack n={number.get(id) ?? 0} seen={seen.has(id)} />
                {isTop && pile.length > 1 && (
                  <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-highlight px-1.5 text-[11px] font-bold text-white shadow">
                    ×{pile.length}
                  </span>
                )}
              </motion.div>
            );
          }),
        )}

        {cards.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <p className="font-serif text-[24px] text-foreground-muted">The table is empty</p>
            <p className="mt-1 text-[14px] text-foreground-subtle">
              Cards land here face-down as students submit their research goals.
            </p>
          </div>
        )}
    </div>
  );
}

/** The opened card: flies to the centre and flips face-up. */
export function CardZoom({
  card,
  number,
  footer,
  onClose,
  onStep,
}: {
  card: GoalCardView;
  number: number;
  footer: string;
  onClose: () => void;
  onStep: (d: number) => void;
}) {
  return (
    <motion.div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-[2px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ perspective: 2000 }}
    >
      <motion.div
        key={card.id}
        onClick={(e) => e.stopPropagation()}
        initial={{ rotateY: 180, scale: 0.35, y: 120 }}
        animate={{ rotateY: 0, scale: 1, y: -24 }}
        exit={{ scale: 0.6, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 110, damping: 15 }}
        className="relative"
        style={{ width: 720, transformStyle: 'preserve-3d' }}
      >
        <div style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
          <GoalCardFace name={card.name} values={card.values} size="lg" footer={`Card #${String(number).padStart(2, '0')} · ${footer}`} />
        </div>
        <div
          className="absolute inset-0"
          style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
        >
          <GoalCardBack n={number} className="rounded-3xl" />
        </div>
        <div className="absolute -bottom-16 left-0 right-0 flex items-center justify-center gap-3">
          <RoundBtn label="Previous card" onClick={() => onStep(-1)}>
            <FiChevronLeft />
          </RoundBtn>
          <RoundBtn label="Close" onClick={onClose}>
            <FiX />
          </RoundBtn>
          <RoundBtn label="Next card" onClick={() => onStep(1)}>
            <FiChevronRight />
          </RoundBtn>
        </div>
      </motion.div>
    </motion.div>
  );
}

function RoundBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-stone-800 shadow-lg hover:bg-white [&_svg]:h-5 [&_svg]:w-5"
    >
      {children}
    </button>
  );
}

/** Random card, preferring ones not opened yet. */
export function pickRandom(cards: GoalCardView[], opened: Set<string>): string | null {
  if (!cards.length) return null;
  const fresh = cards.filter((c) => !opened.has(c.id));
  const pool = fresh.length ? fresh : cards;
  return pool[Math.floor(Math.random() * pool.length)].id;
}
