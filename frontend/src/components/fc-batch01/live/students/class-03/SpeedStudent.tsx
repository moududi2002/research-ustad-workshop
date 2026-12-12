// src/components/fc-batch01/live/students/class-03/SpeedStudent.tsx
'use client';

// Activity 01 on the phone — Design Match speed round.
// Pick a nickname, then tap a coloured answer as fast as you can.

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiAward, FiCheckCircle, FiLock, FiXCircle } from 'react-icons/fi';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import { Shape, TILE } from '@/components/fc-batch01/slides/layouts/class-03/SpeedC3';
import { Card, Countdown, Loading, StudentShell, useAccepting, useClientToken, Waiting } from '../StudentShell';
import { cn } from '@/lib/utils';

const SUB = 'Activity 01 · Design Match';
const NICK_KEY = 'fc-batch01.nickname';

export default function SpeedStudent({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const live = useActivityLive(slug, { enabled: Boolean(token), clientToken: token });
  if (!live.view?.speed) {
    return (
      <StudentShell heading={heading} sub={SUB}>
        <Loading error={live.error} />
      </StudentShell>
    );
  }
  return <Game slug={slug} heading={heading} token={token} live={live} />;
}

function readNick() {
  try {
    return localStorage.getItem(NICK_KEY) ?? '';
  } catch {
    return '';
  }
}

function Game({ slug, heading, token, live }: { slug: string; heading: string; token: string; live: ReturnType<typeof useActivityLive> }) {
  const { view, mine, recordMine, offline, offset } = live;
  // rendered only after the live view loaded (client side), so localStorage is safe here
  const [nick, setNick] = useState(readNick);
  const [draft, setDraft] = useState(nick);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const accepting = useAccepting(view, offset.current);
  const sp = view!.speed!;
  const cur = sp.current >= 0 ? sp.items[sp.current] : undefined;
  const my = cur ? mine[cur.id] : undefined;
  const total = Object.values(mine).reduce((s, p) => s + Number(p.pts ?? 0), 0);
  const me = sp.leaderboard.find((r) => r.name === nick);

  const saveNick = () => {
    const n = draft.trim().slice(0, 24);
    if (!n) return;
    try {
      localStorage.setItem(NICK_KEY, n);
    } catch {
      /* ignore */
    }
    setNick(n);
  };

  const answer = async (i: number) => {
    if (!cur || busy) return;
    setBusy(true);
    setErr(null);
    const payload = { name: nick, choice: String(i) };
    try {
      const v = await respondActivity(slug, { itemId: cur.id, clientToken: token, payload });
      recordMine(cur.id, payload, v);
    } catch (e) {
      if ((e as { status?: number }).status === 409) recordMine(cur.id, payload);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  if (!nick) {
    return (
      <StudentShell heading={heading} sub={SUB} offline={offline}>
        <Card>
          <h1 className="font-serif text-2xl">Pick a nickname</h1>
          <p className="mt-1 text-sm text-foreground-muted">It appears on the leaderboard. Keep it friendly!</p>
          <input value={draft} maxLength={24} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. RCT Rockstar" className="mt-3 w-full rounded-xl border border-border bg-background px-3 py-3 text-[16px] outline-none focus:border-accent!" />
          <button type="button" onClick={saveNick} disabled={!draft.trim()} className="mt-3 w-full rounded-xl bg-accent py-3 font-semibold text-white disabled:opacity-40">
            I’m ready
          </button>
        </Card>
      </StudentShell>
    );
  }

  return (
    <StudentShell heading={heading} sub={SUB} offline={offline}>
      <div className="mb-3 flex items-center justify-between rounded-2xl bg-[#333456] px-4 py-2.5 text-white">
        <span className="font-semibold">{nick}</span>
        <span className="font-mono text-sm">
          {total} pts{me ? ` · #${me.rank}` : ''}
        </span>
      </div>
      {view!.status === 'idle' && <Waiting title="You’re in! 🎮" text="Look at the big screen. Question 1 starts soon — faster correct answers earn more points." />}
      {view!.status === 'ended' && (
        <Card>
          <div className="py-4 text-center">
            <FiAward className="mx-auto h-12 w-12 text-[#C99589]" />
            <h1 className="mt-2 font-serif text-2xl">Final score: {total}</h1>
            <p className="text-sm text-foreground-muted">{me ? `You finished #${me.rank}` : 'Thanks for playing!'}</p>
          </div>
        </Card>
      )}
      {view!.status === 'live' && cur && (
        <div className="space-y-3">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground-subtle">
                Question {sp.current + 1} / {sp.items.length}
              </p>
              {!my && <Countdown endsAt={view!.windowEndsAt} offsetMs={offset.current} active />}
            </div>
            <p className="mt-1 text-[15.5px] font-semibold leading-snug">{cur.text}</p>
          </Card>
          {!my ? (
            accepting ? (
              <div className="grid grid-cols-1 gap-2.5">
                {cur.options.map((o, i) => (
                  <motion.button key={o} type="button" whileTap={{ scale: 0.97 }} disabled={busy} onClick={() => answer(i)} className="flex items-center gap-3 rounded-2xl px-4 py-4 text-left text-[16px] font-bold text-white shadow-md" style={{ background: TILE[i].color }}>
                    <Shape i={i} /> {o}
                  </motion.button>
                ))}
              </div>
            ) : (
              <Card>
                <p className="flex items-center gap-2 text-sm text-foreground-muted">
                  <FiLock /> Time’s up for this question.
                </p>
              </Card>
            )
          ) : cur.answer === undefined ? (
            <Card>
              <div className="py-3 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white" style={{ background: TILE[Number(my.choice)].color }}>
                  <Shape i={Number(my.choice)} size={28} />
                </span>
                <p className="mt-3 font-semibold">Locked in!</p>
                <p className="text-sm text-foreground-muted">Wait for the answer on the big screen…</p>
              </div>
            </Card>
          ) : (
            <Card className={cn(Number(my.choice) === cur.answer ? 'border-accent!' : 'border-danger/50!')}>
              <div className="py-2 text-center">
                {Number(my.choice) === cur.answer ? <FiCheckCircle className="mx-auto h-12 w-12 text-accent" /> : <FiXCircle className="mx-auto h-12 w-12 text-danger" />}
                <p className="mt-2 font-serif text-2xl">{Number(my.choice) === cur.answer ? `+${my.pts ?? 0} points` : 'Not this time'}</p>
                <p className="mt-1 text-sm">
                  <b>Answer:</b> {cur.options[cur.answer]}
                </p>
                <p className="mt-1 text-[13px] text-foreground-muted">{cur.why}</p>
              </div>
            </Card>
          )}
          {err && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
        </div>
      )}
    </StudentShell>
  );
}
