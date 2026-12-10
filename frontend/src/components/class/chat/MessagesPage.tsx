// frontend/src/components/class/chat/MessagesPage.tsx
//
// Private messages. Two panes on a wide screen (list and conversation); on a
// phone one pane at a time. No page reload is needed: the list and the open
// conversation check for news every few seconds.

'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { FiEdit, FiMessageSquare, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { CHAT_CHANGED, getChatThreads, type ChatThreadRow } from '@/lib/class/classAccountApi';
import { onSocket, onSocketState } from '@/lib/class/classSocket';
import { usePresence, useSocketState } from '@/lib/class/useChatLive';
import Avatar from '../shared/Avatar';
import { ROLE_LABEL } from '../shared/classRoles';
import { timeAgo } from '../shared/NotificationBell';
import { ErrorBox } from '../assess/AssessUi';
import ConversationPane from './ConversationPane';
import NewMessagePane from './NewMessagePane';

const LIST_POLL_MS = 20_000;
const LIST_POLL_LIVE_MS = 90_000;

export default function MessagesPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [threads, setThreads] = useState<ChatThreadRow[] | null>(null);
  const [error, setError] = useState('');
  const [composing, setComposing] = useState(false);
  const live = useSocketState() === 'online';
  const online = usePresence((threads ?? []).map((t) => t.other.userId));

  // The open conversation lives in the address (?thread=...), so a reload keeps it.
  const active = params.get('thread');

  const open = useCallback(
    (id: string | null) => {
      setComposing(false);
      router.replace(id ? `${pathname}?thread=${id}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const load = useCallback(async () => {
    try {
      setThreads(await getChatThreads());
      setError('');
      window.dispatchEvent(new Event(CHAT_CHANGED));
    } catch (err) {
      setError(apiError(err, 'Unable to load your messages.'));
    }
  }, []);

  useEffect(() => {
    void load();

    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, live ? LIST_POLL_LIVE_MS : LIST_POLL_MS);

    return () => window.clearInterval(timer);
  }, [load, live]);

  // Instant: a new message moves its conversation to the top at once.
  useEffect(() => {
    let wait: number | undefined;
    const soon = () => {
      window.clearTimeout(wait);
      wait = window.setTimeout(() => void load(), 150);
    };
    const offs = ['message:new', 'message:deleted', 'thread:read'].map((e) => onSocket(e, soon));
    const offState = onSocketState((s) => s === 'online' && soon());

    return () => {
      window.clearTimeout(wait);
      offs.forEach((off) => off());
      offState();
    };
  }, [load]);

  const showRight = composing || Boolean(active);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Messages</h1>
        <p className="mt-1 text-sm text-slate-500">Private messages. Only you and the other person can read them.</p>
      </div>

      <div className="grid h-[calc(100vh-15rem)] min-h-[480px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft md:grid-cols-[340px_1fr]">
        <aside className={`min-h-0 flex-col border-slate-200 md:flex md:border-r ${showRight ? 'hidden' : 'flex'}`} aria-label="Conversations">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <p className="font-bold text-slate-900">Conversations</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => void load()} aria-label="Refresh" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                <FiRefreshCw aria-hidden="true" />
              </button>
              <button type="button" onClick={() => { setComposing(true); router.replace(pathname, { scroll: false }); }} className="inline-flex items-center gap-2 rounded-lg bg-[#3A5A78] px-3 py-2 text-xs font-bold text-white hover:bg-[#263D55]">
                <FiEdit aria-hidden="true" /> New message
              </button>
            </div>
          </div>

          <ErrorBox message={error} />

          <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto" data-testid="thread-list">
            {threads === null && !error && <li className="p-5 text-sm text-slate-400">Loading...</li>}
            {threads?.length === 0 && <li className="p-5 text-sm leading-6 text-slate-500">No conversations yet. Press “New message” to write to someone.</li>}
            {threads?.map((thread) => (
              <li key={thread.id}>
                <button
                  type="button"
                  data-testid="thread"
                  aria-current={active === thread.id ? 'true' : undefined}
                  onClick={() => open(thread.id)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#F5F8FB] ${active === thread.id ? 'bg-[#F5F8FB]' : ''}`}
                >
                  <Avatar userId={thread.other.userId} name={thread.other.fullName} avatar={thread.other.avatar} size={40} className="mt-0.5" online={thread.other.active ? online.has(thread.other.userId) : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-sm ${thread.unread ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-800'}`}>{thread.other.fullName}</span>
                      <span className="shrink-0 text-[11px] text-slate-400">{timeAgo(thread.lastMessageAt)}</span>
                    </span>
                    <span className="block truncate text-[11px] text-slate-400">{thread.other.nickname ? `“${thread.other.nickname}” · ` : ''}{ROLE_LABEL[thread.other.role]}</span>
                    <span className={`mt-0.5 flex items-center gap-2 text-xs ${thread.unread ? 'font-semibold text-slate-700' : 'text-slate-500'}`}>
                      <span className="truncate">{thread.lastFromMe ? 'You: ' : ''}{thread.lastPreview || 'Message deleted'}</span>
                      {thread.unread && <span data-testid="unread-dot" aria-label="Unread" className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-[#D79A89]" />}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className={`min-h-0 md:flex md:flex-col ${showRight ? 'flex flex-col' : 'hidden'}`} aria-label="Conversation">
          {composing ? (
            <NewMessagePane
              onBack={() => setComposing(false)}
              onStarted={(id) => {
                void load();
                open(id);
              }}
            />
          ) : active ? (
            <ConversationPane key={active} threadId={active} onBack={() => open(null)} onActivity={() => void load()} />
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-center text-sm text-slate-400">
              <div>
                <FiMessageSquare aria-hidden="true" className="mx-auto mb-3 text-3xl text-slate-300" />
                Choose a conversation, or start a new one.
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}