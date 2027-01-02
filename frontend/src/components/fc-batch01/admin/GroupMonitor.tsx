// src/components/fc-batch01/admin/GroupMonitor.tsx
'use client';

// Instructor's page of the virtual groups: real names, group chats, moderation
// and the controls of the activity. Do not share this page on Zoom.

import { useEffect, useState } from 'react';
import { FiAlertCircle, FiAward, FiEyeOff, FiMessageCircle, FiSlash } from 'react-icons/fi';
import type { GroupMonitorGroup, GroupMonitorMessage, GroupMonitorView, GroupPerson } from '@/data/fc-batch01/live/group-types';
import { groupAdminPost, groupControl, groupHideMessage, groupMessages, useGroupMonitor } from '@/lib/fc-batch01/group-client';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import { cn } from '@/lib/utils';
import { groupTexts } from '../live/groups/group-texts';

const PHASES = { idle: 'Not started', work: 'Groups are working', vote: 'Voting is open', ended: 'Finished' } as const;

export default function GroupMonitor({
  slug,
  title,
  heading,
  slideHref,
  joinPath,
  canReset,
  simple,
}: {
  slug: string;
  title: string;
  heading: string;
  slideHref: string;
  joinPath: string;
  /** admins only (checked on the server too) */
  canReset: boolean;
  /** shown under the switch when Group mode is off, and when the server has no groups */
  simple?: React.ReactNode;
}) {
  const { view, setView, error, chatTick } = useGroupMonitor(slug);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const offset = view ? new Date(view.shared.serverNow).getTime() - Date.now() : 0;
  const secs = useSecondsLeft(view?.shared.endsAt, offset, view?.shared.phase === 'work' && !view.shared.homework);

  const run = async (fn: () => Promise<GroupMonitorView>, ask?: string) => {
    if (ask && !window.confirm(ask)) return;
    setBusy(true);
    setFailed(null);
    try {
      setView(await fn());
    } catch (e) {
      setFailed(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  if (!view) {
    if (error?.status === 404 && simple) return <>{simple}</>;
    return (
      <Box>
        <p className={cn('text-sm', error ? 'text-danger' : 'text-foreground-subtle')}>{error ? error.message : 'Loading groups…'}</p>
      </Box>
    );
  }

  const { shared } = view;
  const { phase, stats } = shared;
  const min = minutes ?? Math.round(shared.durationSec / 60);
  const btn = (label: string, fn: () => Promise<GroupMonitorView>, style: 'primary' | 'plain' | 'danger' = 'plain', ask?: string) => (
    <button
      type="button"
      disabled={busy}
      onClick={() => void run(fn, ask)}
      className={cn(
        'min-h-10 rounded-xl px-4 text-sm font-semibold disabled:opacity-50',
        style === 'primary' && 'bg-accent text-white hover:bg-accent-hover',
        style === 'plain' && 'border border-border bg-surface text-foreground-muted hover:border-accent! hover:text-accent',
        style === 'danger' && 'border border-danger/40! text-danger hover:bg-danger/5',
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      <Box>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Group mode</h2>
            <p className="mt-0.5 max-w-lg text-sm text-foreground-muted">
              {shared.enabled
                ? 'On: students log in, get a code name and work in groups of 3 to 5 inside this website.'
                : 'Off: the QR code opens the simple form, one phone per group, no login.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={shared.enabled}
            aria-label="Group mode"
            disabled={busy || Boolean(shared.homework)}
            onClick={() =>
              void run(
                () => groupAdminPost(slug, '/settings', { enabled: !shared.enabled }),
                phase === 'work' || phase === 'vote' ? 'Students are using this activity now. Change the mode anyway?' : undefined,
              )
            }
            className={cn('relative h-8 w-14 shrink-0 rounded-full transition-colors', shared.enabled ? 'bg-accent' : 'bg-foreground-subtle/50')}
          >
            <span className={cn('absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform', shared.enabled && 'translate-x-6')} />
          </button>
        </div>
      </Box>

      {failed && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger/5 px-4 py-3 text-sm text-danger">
          <FiAlertCircle className="mt-0.5 shrink-0" aria-hidden /> {failed}
        </p>
      )}

      {!shared.enabled ? (
        simple
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-accent">{heading}</p>
              <h1 className="mt-1 font-serif text-2xl font-medium sm:text-3xl">{title}</h1>
              <p className="mt-1 text-sm text-foreground-muted">This page shows real names. Please do not share it on Zoom.</p>
            </div>
            <div className="flex gap-2">
              <PageLink href={slideHref}>Open slide</PageLink>
              <PageLink href={joinPath}>Student page</PageLink>
            </div>
          </div>

          <Box>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="text-base font-semibold">{PHASES[phase]}</p>
              {phase === 'work' && shared.homework && (
                <p className="text-sm font-semibold text-highlight">Open in the LMS until {formatDhaka(shared.homework.dueAt)}</p>
              )}
              {phase === 'work' && !shared.homework && (
                <p className={cn('font-mono text-base font-bold', secs ? 'text-highlight' : 'text-danger')}>
                  {secs ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : 'Time is up, students can still finish'}
                </p>
              )}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
              <Stat label="Students" value={stats.students} />
              <Stat label="In a group" value={stats.seated} />
              <Stat label="Submitted groups" value={`${stats.submitted} of ${stats.groups}`} />
              <Stat label="Votes" value={stats.votes} />
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {phase !== 'work' && !shared.homework && (
                <>
                  <NumberBox label="Minutes" value={min} min={1} max={60} onChange={setMinutes} />
                  {btn(
                    phase === 'idle' ? 'Start' : 'Back to writing',
                    () => groupControl(slug, 'start', min * 60),
                    phase === 'idle' ? 'primary' : 'plain',
                  )}
                </>
              )}
              {phase === 'work' && shared.homework && (
                <p className="text-sm text-foreground-muted">Voting opens by itself at the deadline. Change it in Class Activity (LMS menu).</p>
              )}
              {phase === 'work' && !shared.homework && (
                <>
                  {btn('Open voting', () => groupControl(slug, 'vote'), 'primary', groupTexts(shared.kind).closeAsk)}
                  {btn('5 more minutes', () => groupControl(slug, 'timer', 300))}
                  {btn('Merge small groups', () => groupControl(slug, 'merge'), 'plain', 'Move students who are alone or in pairs into other small groups?')}
                </>
              )}
              {phase === 'vote' && btn('Show winners', () => groupControl(slug, 'end'), 'primary')}
              {!shared.homework && shared.kind !== 'designer' && btn(view.keyShown ? 'Hide the answer key' : 'Send the answer key', () => groupControl(slug, 'key'))}
            </div>
          </Box>

          {view.waiting.length > 0 && (
            <Box>
              <h2 className="text-base font-semibold">Not in a group yet ({view.waiting.length})</h2>
              <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
                {view.waiting.map((p) => (
                  <Person key={p.id} person={p} busy={busy} onBlock={() => void run(() => groupAdminPost(slug, `/members/${p.id}`, { blocked: !p.blocked }))} />
                ))}
              </ul>
            </Box>
          )}

          <div className="grid items-start gap-4 md:grid-cols-2">
            {view.groups
              .filter((g) => g.members.length > 0 || g.submittedAt)
              .map((g) => (
                <GroupBox
                  key={g.id}
                  slug={slug}
                  group={g}
                  view={view}
                  busy={busy}
                  chat={open === g.id}
                  tick={chatTick[g.id] ?? 0}
                  onChat={() => setOpen(open === g.id ? null : g.id)}
                  onFlags={(flags) => void run(() => groupAdminPost(slug, `/groups/${g.id}`, flags))}
                  onBlock={(p) => void run(() => groupAdminPost(slug, `/members/${p.id}`, { blocked: !p.blocked }), p.blocked ? undefined : `Remove ${p.fullName} from the activity?`)}
                />
              ))}
          </div>

          <Box>
            <h2 className="text-base font-semibold">Settings</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <NumberBox label="Number of groups" value={count ?? view.groupCount} min={1} max={60} onChange={setCount} />
              {btn('Save', () => groupAdminPost(slug, '/settings', { groupCount: count ?? view.groupCount }))}
              {canReset &&
                btn('Reset the activity', () => groupAdminPost(slug, '/reset'), 'danger', 'Delete all groups, chats, answers and votes of this activity? This cannot be undone.')}
            </div>
            <p className="mt-2 text-sm text-foreground-muted">A group counts as full with 3 students. When all groups are full, seats 4 and 5 open for late students.</p>
          </Box>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function GroupBox({
  slug,
  group: g,
  view,
  busy,
  chat,
  tick,
  onChat,
  onFlags,
  onBlock,
}: {
  slug: string;
  group: GroupMonitorGroup;
  view: GroupMonitorView;
  busy: boolean;
  chat: boolean;
  tick: number;
  onChat: () => void;
  onFlags: (flags: { hidden?: boolean; verified?: boolean }) => void;
  onBlock: (p: GroupPerson) => void;
}) {
  const [answers, setAnswers] = useState(false);
  const action = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-semibold text-foreground-muted hover:border-accent! hover:text-accent disabled:opacity-50';
  return (
    <section className={cn('rounded-2xl border border-border bg-surface p-4', g.hidden && 'opacity-60')}>
      <div className="flex items-baseline gap-2">
        <h3 className="min-w-0 flex-1 truncate text-lg">{g.name || `Group ${g.number}`}</h3>
        <span className={cn('shrink-0 text-[13px] font-semibold', g.submittedAt ? 'text-accent' : 'text-foreground-muted')}>
          {g.submittedAt ? 'Submitted' : g.fromClass ? 'Submitted in class, not final yet' : `${g.filled} of ${view.shared.fields.length} written`}
          {(view.shared.phase === 'vote' || view.shared.phase === 'ended') && ` · ${g.votes} votes`}
        </span>
      </div>
      <ul className="mt-1">
        {g.members.map((p) => (
          <Person key={p.id} person={p} busy={busy} onBlock={() => onBlock(p)} />
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" aria-expanded={chat} onClick={onChat} className={action}>
          <FiMessageCircle aria-hidden /> {chat ? 'Close chat' : 'Read chat'}
        </button>
        <button type="button" aria-expanded={answers} onClick={() => setAnswers((a) => !a)} className={action}>
          {answers ? 'Hide answers' : 'Answers'}
        </button>
        {g.submittedAt && (
          <button type="button" disabled={busy} aria-pressed={g.verified} onClick={() => onFlags({ verified: !g.verified })} className={cn(action, g.verified && 'border-accent! bg-accent-soft text-accent')}>
            <FiAward aria-hidden /> {g.verified ? groupTexts(view.shared.kind).verified : groupTexts(view.shared.kind).verify}
          </button>
        )}
        <button type="button" disabled={busy} aria-pressed={g.hidden} onClick={() => onFlags({ hidden: !g.hidden })} className={action}>
          <FiEyeOff aria-hidden /> {g.hidden ? 'Show to the class' : 'Hide from the class'}
        </button>
      </div>
      {answers && (
        <dl className="mt-3 space-y-2 border-t border-border pt-3 text-sm">
          {view.shared.fields.map((f) => (
            <div key={f.key}>
              <dt className="text-[13px] font-semibold text-foreground-muted">
                {f.label} {f.evidence && g.values[`${f.key}__ev`] && `(${g.values[`${f.key}__ev`].replace(/,/g, ', ')})`}
              </dt>
              <dd>{g.values[f.key] || <span className="text-foreground-subtle">Nothing yet</span>}</dd>
            </div>
          ))}
        </dl>
      )}
      {chat && <GroupChatLog slug={slug} groupId={g.id} tick={tick} />}
    </section>
  );
}

function GroupChatLog({ slug, groupId, tick }: { slug: string; groupId: string; tick: number }) {
  const [list, setList] = useState<GroupMonitorMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let on = true;
    groupMessages(slug, groupId)
      .then((m) => on && setList(m))
      .catch((e: unknown) => on && setError(e instanceof Error ? e.message : 'Could not load the chat'));
    return () => {
      on = false;
    };
  }, [slug, groupId, tick]);

  const hide = (m: GroupMonitorMessage) =>
    groupHideMessage(slug, m.id, !m.hidden)
      .then(setList)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not change the message'));

  return (
    <div className="mt-3 max-h-80 overflow-y-auto border-t border-border pt-3 text-sm">
      {error && <p className="text-danger">{error}</p>}
      {list?.length === 0 && <p className="text-foreground-muted">No messages yet.</p>}
      <ul className="space-y-2">
        {list?.map((m) =>
          m.system ? (
            <li key={m.id} className="text-[13px] text-foreground-subtle">{m.text}</li>
          ) : (
            <li key={m.id} className="flex items-start gap-2">
              <p className={cn('min-w-0 flex-1 whitespace-pre-wrap break-words', m.hidden && 'text-foreground-subtle line-through')}>
                <b>{m.fullName}</b> <span className="text-[13px] text-foreground-muted">({m.code})</span>
                <br />
                {m.text}
              </p>
              <button type="button" onClick={() => void hide(m)} className="shrink-0 py-0.5 text-[13px] font-semibold text-foreground-muted hover:text-danger">
                {m.hidden ? 'Show' : 'Hide'}
              </button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

function Person({ person: p, busy, onBlock }: { person: GroupPerson; busy: boolean; onBlock: () => void }) {
  return (
    <li className="flex items-center gap-2 py-1.5 text-sm">
      <span className="text-lg" aria-hidden>{p.emoji}</span>
      <span className={cn('min-w-0 flex-1', p.blocked && 'text-foreground-subtle line-through')}>
        <span className="font-semibold">{p.fullName}</span> <span className="text-[13px] text-foreground-muted">{p.code}</span>
        {p.studentId && <span className="block text-[12.5px] text-foreground-subtle">{p.studentId}</span>}
      </span>
      <button type="button" disabled={busy} onClick={onBlock} className="inline-flex shrink-0 items-center gap-1 py-1 text-[13px] font-semibold text-foreground-subtle hover:text-danger">
        <FiSlash aria-hidden /> {p.blocked ? 'Allow again' : 'Block'}
      </button>
    </li>
  );
}

function NumberBox({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-foreground-muted">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value) || min)))}
        className="h-10 w-20 rounded-lg border border-border bg-background px-2 text-foreground"
      />
    </label>
  );
}

const Box = ({ children }: { children: React.ReactNode }) => <section className="rounded-2xl border border-border bg-surface p-5">{children}</section>;

const Stat = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-baseline justify-between gap-2 border-b border-border pb-1.5">
    <dt className="text-foreground-muted">{label}</dt>
    <dd className="font-mono font-semibold">{value}</dd>
  </div>
);

const PageLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-foreground-muted hover:border-accent! hover:text-accent">
    {children}
  </a>
);
