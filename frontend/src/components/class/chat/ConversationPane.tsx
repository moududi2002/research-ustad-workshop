// frontend/src/components/class/chat/ConversationPane.tsx
//
// One open conversation: messages (oldest first), older pages, the message
// box and a small poll so new messages appear without a refresh.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiRefreshCw, FiTrash2 } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  CHAT_CHANGED,
  deleteChatMessage,
  getChatMessages,
  sendChatMessage,
  type ChatMessage,
  type ChatPage,
} from '@/lib/class/classAccountApi';
import Avatar from '../shared/Avatar';
import { useClassUser } from '../shared/ClassGuard';
import { useMyPicture } from '../shared/MyProfileContext';
import { ROLE_LABEL } from '../shared/classRoles';
import { ErrorBox } from '../assess/AssessUi';
import Composer from './Composer';
import { mergeMessages, shortTime } from './chatUtils';

const POLL_MS = 8000;

export default function ConversationPane({
  threadId,
  onBack,
  onActivity,
}: {
  threadId: string;
  onBack: () => void;
  // Something changed (opened, sent): the list should refresh.
  onActivity: () => void;
}) {
  const me = useClassUser();
  const mine = useMyPicture();
  const [head, setHead] = useState<ChatPage['thread'] | null>(null);
  const [rows, setRows] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [older, setOlder] = useState(false);
  const [confirmId, setConfirmId] = useState('');

  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  // The latest page. Older pages already loaded stay.
  const refresh = useCallback(
    async (first = false) => {
      try {
        const page = await getChatMessages(threadId);

        setHead(page.thread);
        setRows((current) => mergeMessages(first ? [] : current, page.rows));

        if (first) setHasMore(page.hasMore);

        setError('');
        window.dispatchEvent(new Event(CHAT_CHANGED));
      } catch (err) {
        if (first) setError(apiError(err, 'Unable to open this conversation.'));
      }
    },
    [threadId],
  );

  useEffect(() => {
    setHead(null);
    setRows([]);
    setHasMore(false);
    setConfirmId('');
    stick.current = true;

    void refresh(true).then(onActivity);

    const timer = window.setInterval(() => {
      // Nobody is looking: no need to ask (and the thread is not marked as read).
      if (!document.hidden) void refresh();
    }, POLL_MS);

    return () => window.clearInterval(timer);
    // onActivity is a stable callback of the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId, refresh]);

  // New message at the bottom: stay at the bottom, unless the person scrolled up to read.
  useEffect(() => {
    const el = box.current;

    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [rows]);

  async function loadOlder() {
    if (older || rows.length === 0) return;

    setOlder(true);
    stick.current = false;

    const el = box.current;
    const before = el ? el.scrollHeight - el.scrollTop : 0;

    try {
      const page = await getChatMessages(threadId, rows[0].seq);

      setRows((current) => mergeMessages(current, page.rows));
      setHasMore(page.hasMore);

      // Keep what the person was reading in place.
      requestAnimationFrame(() => {
        if (box.current) box.current.scrollTop = box.current.scrollHeight - before;
      });
    } catch (err) {
      toast.error(apiError(err, 'Unable to load older messages.'));
    } finally {
      setOlder(false);
    }
  }

  async function send(body: string) {
    try {
      const message = await sendChatMessage(threadId, body);

      stick.current = true;
      setRows((current) => mergeMessages(current, [message]));
      onActivity();
    } catch (err) {
      toast.error(apiError(err, 'Unable to send the message.'));
      throw err;
    }
  }

  async function remove(message: ChatMessage) {
    try {
      await deleteChatMessage(message.id);
      setRows((current) => mergeMessages(current, [{ ...message, deleted: true, body: '' }]));
      setConfirmId('');
      onActivity();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the message.'));
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="conversation">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <button type="button" onClick={onBack} aria-label="Back to the list" className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden">
          <FiArrowLeft aria-hidden="true" />
        </button>
        {head ? (
          <>
            <Avatar userId={head.other.userId} name={head.other.fullName} avatar={head.other.avatar} size={40} />
          <div className="min-w-0">
            <p className="truncate font-bold text-slate-900">{head.other.fullName}{head.other.nickname ? <span className="font-normal text-slate-400"> “{head.other.nickname}”</span> : null}</p>
            <p className="text-xs text-slate-500">
              {ROLE_LABEL[head.other.role]}
              {head.other.studentId ? ` · ${head.other.studentId}` : ''}
              {!head.other.active ? ' · account not active' : ''}
            </p>
          </div>
          </>
        ) : (
          <p className="text-sm text-slate-400">Loading...</p>
        )}
      </div>

      <div
        ref={box}
        onScroll={() => {
          const el = box.current;

          if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[#F5F8FB] px-4 py-4"
        data-testid="messages"
      >
        <ErrorBox message={error} />

        {hasMore && (
          <div className="text-center">
            <button type="button" onClick={() => void loadOlder()} disabled={older} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
              {older && <FiRefreshCw className="animate-spin" aria-hidden="true" />} Load older messages
            </button>
          </div>
        )}

        {head && rows.length === 0 && !error && <p className="py-10 text-center text-sm text-slate-400">No messages yet.</p>}

        {rows.map((message) => (
          <div key={message.seq} className={`flex items-end gap-2 ${message.mine ? 'justify-end' : 'justify-start'}`} data-testid="message">
            {!message.mine && head && <Avatar userId={head.other.userId} name={head.other.fullName} avatar={head.other.avatar} size={28} className="mb-1" />}
            <div className={`group max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-soft sm:max-w-[70%] ${message.mine ? 'rounded-br-md bg-[#263D55] text-white' : 'rounded-bl-md bg-white text-slate-800'}`}>
              {message.deleted ? (
                <p className={`italic ${message.mine ? 'text-slate-300' : 'text-slate-400'}`}>Message deleted</p>
              ) : (
                <p className="whitespace-pre-wrap break-words">{message.body}</p>
              )}
              <p className={`mt-1 flex items-center justify-end gap-2 text-[10px] ${message.mine ? 'text-slate-300' : 'text-slate-400'}`}>
                {shortTime(message.createdAt)}
                {message.mine && !message.deleted && (
                  confirmId === message.id ? (
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      Delete?
                      <button type="button" onClick={() => void remove(message)} className="underline">Yes</button>
                      <button type="button" onClick={() => setConfirmId('')} className="underline">No</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmId(message.id)} aria-label="Delete this message" className="opacity-60 transition hover:opacity-100 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-70">
                      <FiTrash2 aria-hidden="true" />
                    </button>
                  )
                )}
              </p>
            </div>
            {message.mine && <Avatar userId={me.id} name={me.fullName} avatar={mine.avatar} size={28} className="mb-1" />}
          </div>
        ))}
      </div>

      {head && !head.canReply && (
        <p data-testid="cannot-reply" className="border-t border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
          You can read this conversation, but you can no longer write to this person (for example they are not in a shared batch any more).
        </p>
      )}

      <Composer onSend={send} disabled={!head || !head.canReply} />
    </div>
  );
}