// frontend/src/lib/class/useChatLive.ts
//
// Small hooks on top of the socket: connection state, who is online, who is
// typing.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
  askSocket,
  emitSocket,
  getSocketState,
  onSocket,
  onSocketState,
  type SocketState,
} from './classSocket';

export function useSocketState(): SocketState {
  const [state, setState] = useState<SocketState>(getSocketState());

  useEffect(() => {
    setState(getSocketState());

    return onSocketState(setState);
  }, []);

  return state;
}

// Which of these people are online (only people you have a conversation with are answered).
export function usePresence(userIds: string[]): Set<string> {
  const [online, setOnline] = useState<Set<string>>(new Set());
  const state = useSocketState();
  const key = [...new Set(userIds.filter(Boolean))].sort().join(',');

  useEffect(() => {
    const ids = key ? key.split(',') : [];

    if (state !== 'online' || ids.length === 0) {
      setOnline(new Set());
      return undefined;
    }

    let stopped = false;

    void askSocket<{ online: string[] }>('presence:query', { userIds: ids }).then((answer) => {
      if (!stopped && answer) setOnline(new Set(answer.online));
    });

    const off = onSocket('presence', (p: { userId: string; online: boolean }) => {
      if (!ids.includes(p.userId)) return;

      setOnline((current) => {
        const next = new Set(current);

        if (p.online) next.add(p.userId);
        else next.delete(p.userId);

        return next;
      });
    });

    return () => {
      stopped = true;
      off();
    };
  }, [key, state]);

  return online;
}

// True while the other person types in this conversation (clears itself after 6 s).
export function useTypingOf(threadId: string): boolean {
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    setTyping(false);

    let timer: number | undefined;

    const stop = () => {
      window.clearTimeout(timer);
      setTyping(false);
    };

    const offTyping = onSocket('typing', (p: { threadId: string; typing: boolean }) => {
      if (p.threadId !== threadId) return;

      window.clearTimeout(timer);

      if (p.typing) {
        setTyping(true);
        timer = window.setTimeout(stop, 6000);
      } else {
        setTyping(false);
      }
    });

    // A new message from them means they are no longer typing.
    const offMessage = onSocket('message:new', (p: { threadId: string; message: { mine: boolean } }) => {
      if (p.threadId === threadId && !p.message.mine) stop();
    });

    return () => {
      window.clearTimeout(timer);
      offTyping();
      offMessage();
    };
  }, [threadId]);

  return typing;
}

// Tells the other person that I am typing: "true" at most every 2.5 s while
// I type, "false" after 3 s of silence or when I send / leave.
export function useTypingSender(threadId: string): (active: boolean) => void {
  const lastSent = useRef(0);
  const idle = useRef<number | undefined>(undefined);
  const on = useRef(false);

  useEffect(
    () => () => {
      window.clearTimeout(idle.current);

      if (on.current) emitSocket('typing', { threadId, typing: false });

      on.current = false;
      lastSent.current = 0;
    },
    [threadId],
  );

  return useCallback(
    (active: boolean) => {
      window.clearTimeout(idle.current);

      if (!active) {
        if (on.current) emitSocket('typing', { threadId, typing: false });

        on.current = false;
        lastSent.current = 0;
        return;
      }

      const now = Date.now();

      if (!on.current || now - lastSent.current > 2500) {
        emitSocket('typing', { threadId, typing: true });
        lastSent.current = now;
        on.current = true;
      }

      idle.current = window.setTimeout(() => {
        emitSocket('typing', { threadId, typing: false });
        on.current = false;
        lastSent.current = 0;
      }, 3000);
    },
    [threadId],
  );
}