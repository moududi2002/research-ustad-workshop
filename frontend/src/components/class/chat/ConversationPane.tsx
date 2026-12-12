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
  markChatRead,
  sendChatImage,
  sendChatMessage,
  type ChatMessage,
  type ChatPage,
} from '@/lib/class/classAccountApi';
import { onSocket, onSocketState } from '@/lib/class/classSocket';
import { usePresence, useSocketState, useTypingOf, useTypingSender } from '@/lib/class/useChatLive';
import Avatar from '../shared/Avatar';
import { useClassUser } from '../shared/ClassGuard';
import { useMyPicture } from '../shared/MyProfileContext';
import { ROLE_LABEL } from '../shared/classRoles';
import { ErrorBox } from '../assess/AssessUi';
import ChatImage from './ChatImage';
import Composer from './Composer';
import { mergeMessages, shortTime } from './chatUtils';

// The live connection brings news at once; the timer is only a safety net.
const POLL_MS = 8000;
const POLL_LIVE_MS = 60_000;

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
  const live = useSocketState() === 'online';
  const typing = useTypingOf(threadId);
  const sendTyping = useTypingSender(threadId);
  const online = usePresence(head ? [head.other.userId] : []).has(head?.other.userId ?? '');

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
    }, live ? POLL_LIVE_MS : POLL_MS);

    // Coming back to the tab: catch up and mark as read.
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };

    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // onActivity is a stable callback of the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId, refresh, live]);

  // Instant: new and deleted messages arrive through the live connection.
  useEffect(() => {
    const offNew = onSocket('message:new', (p: { threadId: string; message: ChatMessage }) => {
      if (p.threadId !== threadId) return;

      if (p.message.mine) stick.current = true;

      setRows((current) => mergeMessages(current, [p.message]));

      if (!p.message.mine && !document.hidden) {
        void markChatRead(threadId)
          .then(onActivity)
          .catch(() => undefined);
      } else {
        onActivity();
      }
    });

    const offDeleted = onSocket('message:deleted', (p: { threadId: string; seq: number }) => {
      if (p.threadId !== threadId) return;

      setRows((current) => current.map((row) => (row.seq === p.seq ? { ...row, deleted: true, body: '', image: null } : row)));
      onActivity();
    });

    // After a lost connection: fetch what was missed.
    const offState = onSocketState((state) => {
      if (state === 'online') void refresh();
    });

    return () => {
      offNew();
      offDeleted();
      offState();
    };
    // onActivity is a stable callback of the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId, refresh]);

  // New message at the bottom: stay at the bottom, unless the person scrolled up to read.
  useEffect(() => {
    const el = box.current;

    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [rows, typing]);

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

  async function sendImage(picture: Blob, caption: string) {
    try {
      const message = await sendChatImage(threadId, picture, caption);

      stick.current = true;
      setRows((current) => mergeMessages(current, [message]));
      onActivity();
    } catch (err) {
      toast.error(apiError(err, 'Unable to send the picture.'));
      throw err;
    }
  }

  async function remove(message: ChatMessage) {
    try {
      await deleteChatMessage(message.id);
      setRows((current) => mergeMessages(current, [{ ...message, deleted: true, body: '', image: null }]));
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
            <Avatar userId={head.other.userId} name={head.other.fullName} avatar={head.other.avatar} size={40} online={head.other.active ? online : undefined} />
          <div className="min-w-0">
            <p className="truncate font-bold text-slate-900">{head.other.fullName}{head.other.nickname ? <span className="font-normal text-slate-400"> “{head.other.nickname}”</span> : null}</p>
            <p className="text-xs text-slate-500">
              {typing ? (
                <span data-testid="typing-header" className="font-semibold text-emerald-600">typing...</span>
              ) : online ? (
                <span data-testid="online-label" className="font-semibold text-emerald-600">Online</span>
              ) : null}
              {typing || online ? ' · ' : ''}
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
                <>
                  {message.image && (
                    <div className={message.body ? 'mb-2' : ''}>
                      <ChatImage
                        id={message.image.id}
                        onLoad={() => {
                          if (stick.current && box.current) box.current.scrollTop = box.current.scrollHeight;
                        }}
                      />
                    </div>
                  )}
                  {message.body && <p className="whitespace-pre-wrap wrap-break-word">{message.body}</p>}
                </>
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
                    <button type="button" onClick={() => setConfirmId(message.id)} aria-label="Delete this message" className="opacity-60 transition hover:opacity-100 focus:opacity-100 pointer-fine:sm:opacity-0 pointer-fine:sm:group-hover:opacity-70">
                      <FiTrash2 aria-hidden="true" />
                    </button>
                  )
                )}
              </p>
            </div>
            {message.mine && <Avatar userId={me.id} name={me.fullName} avatar={mine.avatar} size={28} className="mb-1" />}
          </div>
        ))}

        {typing && head && (
          <div className="flex items-end gap-2" data-testid="typing-bubble" aria-label={`${head.other.fullName} is typing`}>
            <Avatar userId={head.other.userId} name={head.other.fullName} avatar={head.other.avatar} size={28} className="mb-1" />
            <div className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-soft">
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
            </div>
          </div>
        )}
      </div>

      {head && !head.canReply && (
        <p data-testid="cannot-reply" className="border-t border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
          You can read this conversation, but you can no longer write to this person (for example they are not in a shared batch any more).
        </p>
      )}

      <Composer onSend={send} onSendImage={sendImage} onTyping={sendTyping} disabled={!head || !head.canReply} />
    </div>
  );
}