// frontend/src/components/class/shared/NotificationBell.tsx
//
// The bell in the header. It shows what is new for the logged-in person
// (notices, new content, grades, forum replies ...). Opening it marks
// everything as seen.

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { IconType } from 'react-icons';
import { FiUser,
  FiAward,
  FiBell,
  FiCheckCircle,
  FiClipboard,
  FiEdit3,
  FiInbox,
  FiMessageSquare,
  FiPlayCircle,
} from 'react-icons/fi';

import {
  getNotifications,
  markNotificationsSeen,
  type NotificationItem,
  type NotificationType,
} from '@/lib/class/classCommunityApi';
import { onSocket } from '@/lib/class/classSocket';

const ICONS: Record<NotificationType, IconType> = {
  notice: FiBell,
  resource: FiPlayCircle,
  exam: FiEdit3,
  assignment: FiClipboard,
  graded: FiCheckCircle,
  certificate: FiAward,
  forum_reply: FiMessageSquare,
  forum_thread: FiMessageSquare,
  submission: FiInbox,
  profile_request: FiUser,
};

const POLL_MS = 90_000;

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(diff / 60_000);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 30) return `${days}d ago`;

  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<NotificationItem[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // Read inside async code, where the state value could be out of date.
  const openRef = useRef(false);
  // Newest item time already reported as seen.
  const seenRef = useRef('');

  const markSeen = useCallback((items: NotificationItem[]) => {
    if (items[0] && items[0].at > seenRef.current) {
      seenRef.current = items[0].at;
      void markNotificationsSeen(items[0].at).catch(() => undefined);
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const data = await getNotifications();

      setRows(data.rows);
      setFailed(false);

      // While the list is open, what the person sees counts as seen.
      if (openRef.current) {
        setUnread(0);
        if (data.unread > 0) markSeen(data.rows);
      } else {
        setUnread(data.unread);
      }
    } catch {
      // A bell that cannot load must never disturb the page.
      setFailed(true);
    }
  }, [markSeen]);

  // First load, then every 90 seconds while the tab is visible.
  useEffect(() => {
    void load();

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };

    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  // Instant: the server says "something changed". Each browser waits a random
  // moment (up to 2 s) so many people do not ask at the same second.
  useEffect(() => {
    let wait: number | undefined;

    const off = onSocket('notify:refresh', () => {
      window.clearTimeout(wait);
      wait = window.setTimeout(() => void load(), Math.random() * 2000);
    });

    return () => {
      window.clearTimeout(wait);
      off();
    };
  }, [load]);

  // Close on outside click and Escape.
  useEffect(() => {
    if (!open) return;

    const close = () => {
      openRef.current = false;
      setOpen(false);
      setRows((current) => current && current.map((r) => ({ ...r, unread: false })));
    };

    const onDown = (event: MouseEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) close();
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };

    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function toggle() {
    const next = !open;

    openRef.current = next;
    setOpen(next);

    if (next) {
      // The dots stay until the list is closed, so the person can still see
      // which items were new.
      setUnread(0);
      if (rows && unread > 0) markSeen(rows);
      void load();
    } else {
      setRows((current) => current && current.map((r) => ({ ...r, unread: false })));
    }
  }

  const label = unread > 0 ? `Notifications, ${unread} new` : 'Notifications';

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50"
      >
        <FiBell aria-hidden="true" size={19} />
        {unread > 0 && (
          <span
            data-testid="bell-count"
            className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B07468] px-1 text-[11px] font-bold leading-none text-white"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="fixed inset-x-3 top-18 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[24rem]"
        >
          <div className="flex items-center justify-between border-b border-slate-100 bg-[#F5F8FB] px-4 py-3">
            <p className="font-display text-sm font-extrabold text-[#263D55]">Notifications</p>
            <p className="text-xs text-slate-400">Last 30 days</p>
          </div>

          <div className="max-h-104 overflow-y-auto">
            {!rows && !failed && <p className="p-6 text-center text-sm text-slate-500">Loading...</p>}
            {failed && !rows && <p className="p-6 text-center text-sm text-slate-500">Unable to load right now.</p>}
            {rows && rows.length === 0 && (
              <p className="p-8 text-center text-sm text-slate-500">You are all caught up.</p>
            )}

            {rows && rows.length > 0 && (
              <ul className="divide-y divide-slate-100">
                {rows.map((item) => {
                  const Icon = ICONS[item.type] ?? FiBell;

                  return (
                    <li key={item.key}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          openRef.current = false;
                          setOpen(false);
                        }}
                        className={`flex items-start gap-3 px-4 py-3 transition hover:bg-[#F5F8FB] ${
                          item.unread ? 'bg-rose-50/40' : ''
                        }`}
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
                          <Icon aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className="truncate text-sm font-bold text-slate-900">{item.title}</span>
                            {item.unread && (
                              <span aria-label="New" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#B07468]" />
                            )}
                          </span>
                          <span className="block truncate text-xs text-slate-500">{item.text}</span>
                          <span className="mt-0.5 block text-[11px] text-slate-400">{timeAgo(item.at)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}