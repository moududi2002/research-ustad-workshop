// frontend/src/components/class/outreach/outreachUi.tsx
//
// Shared bits of Mail & SMS: section tabs, header, badges, progress bar.

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiClock, FiEdit3, FiFileText, FiMail, FiMessageSquare } from 'react-icons/fi';

import type { OutreachCampaign, OutreachChannel } from '@/lib/class/classOutreachApi';
import { variableKey, variableLabel } from '@/lib/class/outreachText';

const TABS = [
  { href: '/class/admin/outreach/compose', label: 'Compose', icon: FiEdit3 },
  { href: '/class/admin/outreach/history', label: 'Sent & scheduled', icon: FiClock },
  { href: '/class/admin/outreach/templates', label: 'Templates', icon: FiFileText },
];

export function OutreachHeader({ title, text, actions }: { title: string; text: string; actions?: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C99589]">Mail &amp; SMS</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[#263D55]">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">{text}</p>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>

      <nav aria-label="Mail & SMS" className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                active ? 'bg-[#263D55] text-white shadow-sm' : 'text-slate-600 hover:bg-[#F5F8FB]'
              }`}
            >
              <Icon aria-hidden="true" /> {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function ChannelBadge({ channel, size = 'sm' }: { channel: OutreachChannel; size?: 'sm' | 'lg' }) {
  const email = channel === 'email';
  const Icon = email ? FiMail : FiMessageSquare;
  const box = size === 'lg' ? 'h-11 w-11 text-lg' : 'h-8 w-8 text-sm';

  return (
    <span
      title={email ? 'Email' : 'SMS'}
      className={`inline-grid shrink-0 place-items-center rounded-xl ${box} ${
        email ? 'bg-[#EAF0F6] text-[#3A5A78]' : 'bg-[#FBEDE8] text-[#B5705F]'
      }`}
    >
      <Icon aria-hidden="true" />
    </span>
  );
}

const STATUS: Record<string, { label: string; className: string }> = {
  scheduled: { label: 'Scheduled', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
  sending: { label: 'Sending', className: 'bg-sky-50 text-sky-700 ring-sky-200' },
  done: { label: 'Done', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  cancelled: { label: 'Stopped', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  queued: { label: 'Waiting', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
  sent: { label: 'Sent', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  failed: { label: 'Failed', className: 'bg-red-50 text-red-700 ring-red-200' },
  skipped: { label: 'Skipped', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
};

export function StatusPill({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, className: 'bg-slate-100 text-slate-600 ring-slate-200' };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${s.className}`}>
      {(status === 'sending' || status === 'queued') && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
      {s.label}
    </span>
  );
}

export function ProgressBar({ c }: { c: Pick<OutreachCampaign, 'total' | 'sent' | 'failed' | 'skipped' | 'cancelled'> }) {
  const pct = (n: number) => (c.total ? (n / c.total) * 100 : 0);

  return (
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
      <span className="bg-emerald-500" style={{ width: `${pct(c.sent)}%` }} />
      <span className="bg-red-500" style={{ width: `${pct(c.failed)}%` }} />
      <span className="bg-amber-400" style={{ width: `${pct(c.skipped)}%` }} />
      <span className="bg-slate-300" style={{ width: `${pct(c.cancelled)}%` }} />
    </div>
  );
}

export const when = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(
        new Date(iso),
      )
    : '—';

export const plural = (n: number, word: string) =>
  `${n.toLocaleString('en-IN')} ${n === 1 ? word : word === 'person' ? 'people' : `${word}s`}`;

// "{{first_name}}" -> "@First name" (for titles and lists).
export const readable = (text: string | null | undefined) =>
  String(text || '').replace(/\{\{\s*([A-Za-z_ ]+?)\s*(?:\|[^{}]*)?\}\}/g, (_, key: string) => `@${variableLabel(variableKey(key) ?? key)}`);

// First line of an SMS / email body, as plain text.
export const snippet = (body: string, max = 120) => {
  const text = readable(body).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};
