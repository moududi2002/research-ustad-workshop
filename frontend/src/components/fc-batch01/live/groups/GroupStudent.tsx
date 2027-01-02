// src/components/fc-batch01/live/groups/GroupStudent.tsx
'use client';

// Student page of a group activity: get a code name → join a group → read,
// chat and write together → vote for another group. Classmates see only code
// names. On a phone the group has three tabs; on a computer the chat stays
// next to the papers and the form.
// The LMS shows the same page as homework (Class Activity menu, `embedded`).

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { FiArrowRight, FiAward, FiBookOpen, FiCheck, FiEdit3, FiLogIn, FiLogOut, FiMessageCircle, FiSend } from 'react-icons/fi';
import type { C2Paper } from '@/data/fc-batch01/class-02/slide-types';
import type { GroupCardView, GroupLobbyItem, GroupStudentView } from '@/data/fc-batch01/live/group-types';
import { groupChat, groupPost, type StudentAction, type useGroupStudent } from '@/lib/fc-batch01/group-client';
import { useSecondsLeft } from '@/lib/fc-batch01/useIcebreaker';
import { formatDhaka } from '@/lib/class/dhakaTime';
import { cn } from '@/lib/utils';
import { Card, Countdown, StudentShell, Waiting } from '../students/StudentShell';
import AnswerKeyCard from './AnswerKeyCard';
import GroupForm from './GroupForm';
import DesignTask, { DesignChecks } from './DesignTask';
import { groupTexts } from './group-texts';
import PaperCard, { paperColor } from './PaperCard';

type Live = ReturnType<typeof useGroupStudent>;
type Run = (action: StudentAction, body?: Record<string, unknown>) => Promise<boolean>;

export default function GroupStudent({
  slug,
  heading,
  sub,
  papers,
  live,
  embedded = false,
}: {
  slug: string;
  heading: string;
  sub: string;
  papers: C2Paper[];
  live: Live;
  /** inside the LMS, which has its own header and menu */
  embedded?: boolean;
}) {
  const view = live.view!;
  const { shared, me, room } = view;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run: Run = async (action, body) => {
    setBusy(true);
    setError(null);
    try {
      live.apply(await groupPost(slug, action, body));
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
      void live.reload();
      return false;
    } finally {
      setBusy(false);
    }
  };

  let body: React.ReactNode;
  if (!view.login) body = <LoginCard />;
  else if (!view.allowed || !me)
    body = <Notice title="This activity is for the students of this course" text="You are logged in with an account that is not enrolled in this batch. Please log in with your course account." />;
  else if (me.blocked)
    body = <Notice title="Your access is paused" text="Please send your instructor a message in Zoom." />;
  else if (shared.phase === 'idle')
    body = (
      <>
        <CodeName me={me} />
        <Waiting title="Almost ready" text="Groups open here when your instructor starts the activity. Keep this page open." />
        {shared.kind === 'designer' ? <DesignTask fields={shared.fields} /> : <PapersPreview papers={papers} />}
      </>
    );
  else if (shared.phase === 'work')
    body = room ? (
      <Room slug={slug} live={live} papers={papers} run={run} busy={busy} />
    ) : (
      <Lobby view={view} busy={busy} onJoin={(g) => run('join', { groupId: g.id })} />
    );
  else body = <Cards view={view} busy={busy} onVote={(id) => run('vote', { groupId: id })} />;

  const inRoom = shared.phase === 'work' && Boolean(room);
  const page = (
      <div className={cn('space-y-4', inRoom && 'pb-20 lg:pb-0')}>
        {shared.homework && view.allowed && <HomeworkBar view={view} offset={live.offset} />}
        {error && (
          <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-[14px] font-medium text-danger">
            {error}
          </p>
        )}
        {body}
      </div>
  );
  if (embedded) return page;
  return (
    <StudentShell heading={heading} sub={sub} wide={inRoom || shared.phase === 'vote' || shared.phase === 'ended'}>
      {page}
    </StudentShell>
  );
}

/* ------------------------------------------------------------------ */
/* Before the group                                                    */
/* ------------------------------------------------------------------ */

/** Deadline of the homework, and what comes next. */
function HomeworkBar({ view, offset }: { view: GroupStudentView; offset: number }) {
  const { homework, phase } = view.shared;
  const secs = useSecondsLeft(homework!.dueAt, offset, phase === 'work') ?? 0;
  const left =
    secs >= 86_400
      ? `${Math.floor(secs / 86_400)} d ${Math.floor((secs % 86_400) / 3600)} h left`
      : secs >= 3600
        ? `${Math.floor(secs / 3600)} h ${Math.floor((secs % 3600) / 60)} min left`
        : secs > 0
          ? `${Math.max(1, Math.floor(secs / 60))} min left`
          : 'Closing now';
  return (
    <Card className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
      <p className="text-[14px] leading-snug">
        {phase === 'work' ? (
          <>
            <b>Submit by {formatDhaka(homework!.dueAt)}</b>
            <span className="block text-foreground-muted">After that, everyone can vote for another group.</span>
          </>
        ) : phase === 'vote' ? (
          <b>The deadline has passed. Voting is open.</b>
        ) : (
          <b>This activity is finished.</b>
        )}
      </p>
      {phase === 'work' && (
        <span className={cn('rounded-full px-3 py-1 text-[13px] font-bold tabular-nums', secs < 86_400 ? 'bg-danger/10 text-danger' : 'bg-highlight/10 text-highlight')}>{left}</span>
      )}
    </Card>
  );
}

function LoginCard() {
  const path = usePathname();
  return (
    <Card className="p-6 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
        <FiLogIn className="h-6 w-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl">Log in to join a group</h1>
      <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-foreground-muted">
        Use your Research Ustad course account. Your classmates will see only a code name, never your real name.
      </p>
      {/* A full page load on purpose: the live connection starts after the login. */}
      <a
        href={`/login?next=${encodeURIComponent(path)}`}
        className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent text-[15px] font-semibold text-white hover:bg-accent-hover"
      >
        Log in <FiArrowRight aria-hidden />
      </a>
    </Card>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <Card className="p-6 text-center">
      <h1 className="text-xl">{title}</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-foreground-muted">{text}</p>
    </Card>
  );
}

function CodeName({ me }: { me: NonNullable<GroupStudentView['me']> }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 p-5 text-white shadow-md">
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[36px]" aria-hidden>
        {me.emoji}
      </span>
      <div>
        <p className="text-[13px] text-white/80">Your code name</p>
        <p className="font-serif text-[26px] font-medium leading-tight">{me.code}</p>
        <p className="mt-1 text-[12.5px] leading-snug text-white/80">Classmates see only this name. Your instructor can see who you are.</p>
      </div>
    </div>
  );
}

function PapersPreview({ papers }: { papers: C2Paper[] }) {
  return (
    <section>
      <h2 className="mb-2 text-lg">The three papers</h2>
      <div className="space-y-3">
        {papers.map((p) => (
          <PaperCard key={p.id} paper={p} reader="one member of each group" />
        ))}
      </div>
    </section>
  );
}

function Lobby({ view, busy, onJoin }: { view: GroupStudentView; busy: boolean; onJoin: (g: GroupLobbyItem) => void }) {
  const { shared, me } = view;
  return (
    <>
      <CodeName me={me!} />
      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-2xl">Pick a group</h1>
          <p className="text-[13px] text-foreground-muted">
            {shared.stats.full} {shared.stats.full === 1 ? 'group is' : 'groups are'} full
          </p>
        </div>
        <p className="mt-1 text-[14px] text-foreground-muted">When a group fills up, the next one opens here.</p>
        {shared.lobby.length === 0 ? (
          <Card className="mt-3">
            <p className="text-center text-[14px] text-foreground-muted">Every group is full. Please tell your instructor.</p>
          </Card>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {shared.lobby.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onJoin(g)}
                  className="flex min-h-[72px] w-full items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-left shadow-sm transition-colors hover:border-accent! disabled:opacity-60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-bold">{g.name || `Group ${g.number}`}</span>
                    <span className="block text-[12.5px] text-foreground-muted">
                      {g.name && `Group ${g.number} · `}
                      {g.count === 0 ? 'Be the first and name it' : `${g.count} of ${g.seats} joined`}
                    </span>
                  </span>
                  <span className="flex gap-1" aria-hidden>
                    {Array.from({ length: g.seats }, (_, i) => (
                      <span
                        key={i}
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-full text-[17px]',
                          g.emojis[i] ? 'bg-accent-soft' : 'border-2 border-dashed border-border',
                        )}
                      >
                        {g.emojis[i]}
                      </span>
                    ))}
                  </span>
                  <span className="text-[14px] font-bold text-accent">Join</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* In the group                                                        */
/* ------------------------------------------------------------------ */

type Tab = 'papers' | 'form' | 'chat';

function Room({ slug, live, papers, run, busy }: { slug: string; live: Live; papers: C2Paper[]; run: Run; busy: boolean }) {
  const { shared, me, room, messages } = live.view as GroupStudentView & {
    me: NonNullable<GroupStudentView['me']>;
    room: NonNullable<GroupStudentView['room']>;
  };
  const text = groupTexts(shared.kind);
  const [tab, setTab] = useState<Tab>(shared.homework && (room.submittedAt || room.fromClass) ? 'form' : 'papers');
  const talk = messages.filter((m) => !m.system).length;
  const [seen, setSeen] = useState(talk);
  const unread = tab === 'chat' ? 0 : Math.max(0, talk - seen);
  const open = (t: Tab) => {
    setSeen(talk);
    setTab(t);
  };
  const mySeat = room.members.find((m) => m.code === me.code);
  const secs = useSecondsLeft(shared.endsAt, live.offset, true);
  const readers = (id: string) => room.members.filter((m) => m.paper === id && m.code !== me.code).map((m) => m.code);

  return (
    <>
      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-[22px] leading-tight">{room.name || `Group ${room.number}`}</h1>
            <p className="text-[12.5px] text-foreground-muted">{room.name ? `Group ${room.number}` : 'No name yet'}</p>
          </div>
          {shared.homework ? null : secs ? (
            <Countdown endsAt={shared.endsAt} offsetMs={live.offset} active />
          ) : (
            <span className="shrink-0 rounded-full bg-danger/10 px-2.5 py-1 text-[12px] font-bold text-danger">Time is up, please submit</span>
          )}
        </div>
        <ul className="mt-3 flex flex-wrap gap-2">
          {room.members.map((m) => (
            <li key={m.code} className={cn('flex items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-[13px]', m.code === me.code ? 'bg-accent-soft font-bold' : 'bg-surface-muted')}>
              <span className="text-[17px]" aria-hidden>{m.emoji}</span>
              {m.code === me.code ? `${m.code} (you)` : m.code}
              {m.paper && <span className="ml-0.5 text-[11.5px] font-bold" style={{ color: paperColor(m.paper) }}>{m.paper}</span>}
            </li>
          ))}
        </ul>
        {!room.name && !room.submittedAt && (
          <NameBox first={room.members[0]?.code === me.code} namer={room.members[0]?.code ?? ''} busy={busy} onSave={(name) => run('name', { name })} />
        )}
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          {/* computer: two tabs, the chat is always on the right */}
          <div className="mb-3 hidden gap-1 rounded-xl bg-border/50 p-1 lg:flex">
            <DeskTab on={tab !== 'form'} onClick={() => open('papers')}>
              <FiBookOpen aria-hidden /> {text.read}
            </DeskTab>
            <DeskTab on={tab === 'form'} onClick={() => open('form')}>
              <FiEdit3 aria-hidden /> {text.write}
            </DeskTab>
          </div>

          <div className={cn('space-y-3', tab === 'chat' && 'hidden lg:block', tab === 'form' && 'hidden lg:hidden')}>
            {shared.kind === 'designer' ? (
              <DesignTask fields={shared.fields} />
            ) : (
              <p className="text-[14px] text-foreground-muted">
                Each member reads one paper, then tells the group what it found and what is missing.
              </p>
            )}
            {[...papers]
              .sort((a, b) => Number(b.id === mySeat?.paper) - Number(a.id === mySeat?.paper))
              .map((p) => (
                <PaperCard key={p.id} paper={p} mine={p.id === mySeat?.paper} reader={readers(p.id).join(', ')} />
              ))}
          </div>
          {/* stays mounted: unsaved text is not lost when the tab changes */}
          <div className={cn(tab !== 'form' && 'hidden')}>
            <GroupForm slug={slug} live={live} papers={papers} run={run} busy={busy} />
          </div>
        </div>

        <div className={cn(tab !== 'chat' && 'hidden', 'lg:sticky lg:top-[72px] lg:block')}>
          <Chat slug={slug} live={live} me={me.code} visible={tab === 'chat'} />
        </div>
      </div>

      {!room.submittedAt && me.canLeave && (
        <button
          type="button"
          disabled={busy}
          onClick={() => window.confirm('Leave this group and pick another one?') && void run('leave')}
          className="mx-auto flex items-center gap-1.5 py-2 text-[13px] font-medium text-foreground-subtle hover:text-danger"
        >
          <FiLogOut aria-hidden /> Leave this group
        </button>
      )}

      <nav aria-label="Group" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <PhoneTab on={tab === 'papers'} onClick={() => open('papers')} icon={<FiBookOpen />} label={text.read} />
        <PhoneTab on={tab === 'form'} onClick={() => open('form')} icon={<FiEdit3 />} label={text.write} />
        <PhoneTab on={tab === 'chat'} onClick={() => open('chat')} icon={<FiMessageCircle />} label="Chat" badge={unread} />
      </nav>
    </>
  );
}

function DeskTab({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn('flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-[14px] font-semibold', on ? 'bg-surface text-accent shadow-sm' : 'text-foreground-muted hover:text-foreground')}
    >
      {children}
    </button>
  );
}

function PhoneTab({ on, onClick, icon, label, badge = 0 }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string; badge?: number }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn('relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[12px] font-semibold [&_svg]:h-5 [&_svg]:w-5', on ? 'text-accent' : 'text-foreground-muted')}
    >
      {on && <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-accent" aria-hidden />}
      <span className="relative">
        {icon}
        {badge > 0 && (
          <span className="absolute -right-3 -top-1.5 min-w-[18px] rounded-full bg-danger px-1 text-center text-[11px] font-bold leading-[18px] text-white">{badge > 9 ? '9+' : badge}</span>
        )}
      </span>
      {label}
    </button>
  );
}

function NameBox({ first, namer, busy, onSave }: { first: boolean; namer: string; busy: boolean; onSave: (name: string) => Promise<boolean> }) {
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);
  if (!first && !open) {
    return (
      <p className="mt-3 rounded-xl bg-highlight/10 px-3 py-2.5 text-[13px]">
        {namer} is choosing the group name.{' '}
        <button type="button" onClick={() => setOpen(true)} className="font-semibold text-highlight underline">
          I’ll do it
        </button>
      </p>
    );
  }
  return (
    <form
      className="mt-3 rounded-xl bg-highlight/10 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length >= 2) void onSave(name);
      }}
    >
      <label className="block text-[13px] font-semibold" htmlFor="group-name">
        {first ? 'You are first here. Name your group:' : 'Name your group:'}
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="group-name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          placeholder="Team Sherlock"
          className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-[16px] outline-none focus:border-accent!"
        />
        <button type="submit" disabled={busy || name.trim().length < 2} className="rounded-xl bg-accent px-4 text-[14px] font-semibold text-white disabled:opacity-40">
          Save
        </button>
      </div>
    </form>
  );
}

function Chat({ slug, live, me, visible }: { slug: string; live: Live; me: string; visible: boolean }) {
  const { messages, room, shared } = live.view!;
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const emoji = new Map(room!.members.map((m) => [m.code, m.emoji]));

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages.length, visible]);

  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    setError(null);
    try {
      live.addMessage(await groupChat(slug, t));
      setText('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section aria-label="Group chat" className="flex h-[calc(100dvh-330px)] min-h-[340px] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm lg:h-[calc(100dvh-110px)] lg:max-h-[680px]">
      <div className="border-b border-border px-4 py-2.5">
        <h2 className="text-[16px]">Group chat</h2>
        <p className="text-[12px] text-foreground-muted">Your instructor can read this chat.</p>
      </div>
      <div ref={list} role="log" aria-live="polite" className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3 py-3">
        {!messages.some((m) => !m.system) && (
          <p className="px-4 py-6 text-center text-[13.5px] text-foreground-muted">{groupTexts(shared.kind).chatHint}</p>
        )}
        {messages.map((m) =>
          m.system ? (
            <p key={m.id} className="text-center text-[12px] text-foreground-subtle">{m.text}</p>
          ) : (
            <div key={m.id} className={cn('flex gap-2', m.code === me && 'flex-row-reverse')}>
              <span className="mt-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-[17px]" aria-hidden>
                {emoji.get(m.code) ?? '👤'}
              </span>
              <div className={cn('max-w-[78%]', m.code === me && 'text-right')}>
                <p className="px-1 text-[11.5px] text-foreground-muted">{m.code === me ? 'You' : m.code}</p>
                <p
                  className={cn(
                    'inline-block whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-left text-[14.5px] leading-snug',
                    m.hidden ? 'bg-surface-muted italic text-foreground-subtle' : m.code === me ? 'rounded-tr-sm bg-teal-700 text-white' : 'rounded-tl-sm bg-surface-muted',
                  )}
                >
                  {m.hidden ? 'Removed by the instructor' : m.text}
                </p>
              </div>
            </div>
          ),
        )}
      </div>
      {error && <p role="alert" className="px-4 pb-1 text-[12.5px] text-danger">{error}</p>}
      <form
        className="flex items-end gap-2 border-t border-border p-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <textarea
          value={text}
          rows={1}
          maxLength={400}
          aria-label="Message"
          placeholder="Write to your group"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-[16px] leading-snug outline-none [field-sizing:content] focus:border-accent!"
        />
        <button type="submit" aria-label="Send" disabled={!text.trim() || sending} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-white disabled:opacity-40">
          <FiSend className="h-5 w-5" aria-hidden />
        </button>
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Vote and result                                                     */
/* ------------------------------------------------------------------ */

function Cards({ view, busy, onVote }: { view: GroupStudentView; busy: boolean; onVote: (id: string) => void }) {
  const { shared, me, room } = view;
  const text = groupTexts(shared.kind);
  const voting = shared.phase === 'vote';
  const cards = voting ? shared.cards : [...shared.cards].sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
  const top = Math.max(0, ...cards.map((c) => c.votes ?? 0));

  return (
    <>
      <div>
        <h1 className="text-2xl">{voting ? text.question : 'Results'}</h1>
        <p className="mt-1 text-[14px] text-foreground-muted">
          {voting ? 'Read the cards and vote for one other group. You can change your vote.' : text.result}
        </p>
      </div>
      {voting && shared.kind === 'designer' && <DesignChecks title="Before you vote, ask:" />}
      {cards.length === 0 && (
        <Card>
          <p className="text-center text-[14px] text-foreground-muted">{text.none}</p>
        </Card>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {cards.map((c) => (
          <ResultCard key={c.id} card={c} view={view} mine={c.id === room?.id} voted={me!.vote === c.id} winner={!voting && top > 0 && c.votes === top}>
            {voting && c.id !== room?.id && (
              <button
                type="button"
                disabled={busy}
                aria-pressed={me!.vote === c.id}
                onClick={() => onVote(c.id)}
                className={cn(
                  'mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold',
                  me!.vote === c.id ? 'bg-accent text-white' : 'border border-accent/50! text-accent hover:bg-accent-soft',
                )}
              >
                {me!.vote === c.id ? (
                  <>
                    <FiCheck aria-hidden /> Your vote
                  </>
                ) : (
                  'Vote for this group'
                )}
              </button>
            )}
          </ResultCard>
        ))}
      </div>
      {shared.modelAnswer && (
        <AnswerKeyCard items={shared.modelAnswer} />
      )}
    </>
  );
}

function ResultCard({
  card,
  view,
  mine,
  winner,
  children,
}: {
  card: GroupCardView;
  view: GroupStudentView;
  mine: boolean;
  voted: boolean;
  winner: boolean;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const text = groupTexts(view.shared.kind);
  const rest = view.shared.fields.filter((f) => f.key !== text.main && f.key !== text.second && card.values[f.key]);
  return (
    <Card className={cn('flex flex-col p-4', winner && 'border-highlight! ring-1 ring-highlight/40')}>
      <div className="flex items-center gap-2">
        <h2 className="min-w-0 flex-1 truncate text-[18px]">{card.name}</h2>
        {mine && <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-bold text-accent">Your group</span>}
        {card.votes !== undefined && (
          <span className={cn('inline-flex items-center gap-1 text-[13px] font-bold', winner ? 'text-highlight' : 'text-foreground-muted')}>
            {winner && <FiAward aria-hidden />} {card.votes} {card.votes === 1 ? 'vote' : 'votes'}
          </span>
        )}
      </div>
      <p className="mt-2 text-[12.5px] font-semibold text-foreground-muted">
        {text.mainLabel} <Evidence ids={card.values[`${text.main}__ev`]} />
      </p>
      <p className="font-serif text-[17px] leading-snug">{card.values[text.main]}</p>
      {card.values[text.second] && (
        <>
          <p className="mt-2.5 text-[12.5px] font-semibold text-foreground-muted">{text.secondLabel}</p>
          <p className="text-[14px] leading-snug">{card.values[text.second]}</p>
        </>
      )}
      {rest.length > 0 && (
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="mt-2.5 self-start py-1 text-[13px] font-semibold text-accent">
          {open ? 'Show less' : text.more}
        </button>
      )}
      {open && (
        <dl className="mt-1 space-y-2 border-t border-border pt-2.5 text-[13.5px] leading-snug">
          {rest.map((f) => (
            <div key={f.key}>
              <dt className="font-semibold text-foreground-muted">
                {f.label} {f.evidence && <Evidence ids={card.values[`${f.key}__ev`]} />}
              </dt>
              <dd>{card.values[f.key]}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-auto">{children}</div>
    </Card>
  );
}

export function Evidence({ ids }: { ids?: string }) {
  return (
    <>
      {(ids ?? '')
        .split(',')
        .filter(Boolean)
        .map((id) => (
          <span key={id} className="ml-1 rounded-full px-1.5 py-px text-[11px] font-bold text-white" style={{ background: paperColor(id) }}>
            {id}
          </span>
        ))}
    </>
  );
}
