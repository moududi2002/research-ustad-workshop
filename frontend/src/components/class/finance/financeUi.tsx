// frontend/src/components/class/finance/financeUi.tsx
//
// Shared bits of Investment & Earning: money format, the section tabs,
// period picker and invoice list with preview.

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { FiEye, FiFileText, FiPieChart, FiTrendingDown, FiTrendingUp } from 'react-icons/fi';

import type { ClassUser } from '@/lib/class/classApi';
import type { FileInfo } from '@/lib/class/classFilesApi';
import FileDownloadButton from '../shared/FileDownloadButton';
import FilePreviewModal from '../shared/FilePreviewModal';

/* ------------------------------------------------------------- money */

const bdt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
const usdFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

// ৳ 68,289.65 (Bangladeshi grouping: 1,00,000)
export const taka = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `৳ ${bdt.format(value)}`;

export const dollars = (value: number | null | undefined) =>
  value === null || value === undefined || value === 0 ? '—' : usdFmt.format(value);

// Short form for chart axes: ৳ 25k, ৳ 1.2L
export const takaShort = (value: number) => {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 100000) return `${sign}৳${(abs / 100000).toFixed(abs >= 1000000 ? 0 : 1)}L`;
  if (abs >= 1000) return `${sign}৳${Math.round(abs / 1000)}k`;
  return `${sign}৳${Math.round(abs)}`;
};

export const dayLabel = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d);
};

export const monthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' });
};

export const canManageFinance = (user: ClassUser) =>
  user.role === 'super_admin' || user.permissions.includes('finance.manage');

/* -------------------------------------------------------------- tabs */

const TABS = [
  { href: '/class/admin/finance/investment', label: 'Investment', icon: FiTrendingDown },
  { href: '/class/admin/finance/earning', label: 'Earning', icon: FiTrendingUp },
  { href: '/class/admin/finance/report', label: 'Report', icon: FiPieChart },
];

export function FinanceTabs() {
  const pathname = usePathname();

  return (
    <nav aria-label="Investment & Earning" className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 print:hidden">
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
  );
}

/* ------------------------------------------------------------ period */

export type PeriodKey = 'all' | 'this_year' | 'last_year' | 'last_12' | 'custom';

export interface Period {
  key: PeriodKey;
  from: string;
  to: string;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function periodRange(period: Period): { from?: string; to?: string } {
  const now = new Date();
  const y = now.getUTCFullYear();

  switch (period.key) {
    case 'this_year':
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    case 'last_year':
      return { from: `${y - 1}-01-01`, to: `${y - 1}-12-31` };
    case 'last_12': {
      const start = new Date(Date.UTC(y, now.getUTCMonth() - 11, 1));
      return { from: iso(start), to: iso(now) };
    }
    case 'custom':
      return { from: period.from || undefined, to: period.to || undefined };
    default:
      return {};
  }
}

export function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const field = 'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 outline-hidden focus:border-[#3A5A78]';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Period"
        value={value.key}
        onChange={(e) => onChange({ ...value, key: e.target.value as PeriodKey })}
        className={field}
      >
        <option value="all">All time</option>
        <option value="this_year">This year</option>
        <option value="last_year">Last year</option>
        <option value="last_12">Last 12 months</option>
        <option value="custom">Custom dates</option>
      </select>
      {value.key === 'custom' && (
        <>
          <input type="date" aria-label="From" value={value.from} onChange={(e) => onChange({ ...value, from: e.target.value })} className={field} />
          <span className="text-xs text-slate-400">to</span>
          <input type="date" aria-label="To" value={value.to} onChange={(e) => onChange({ ...value, to: e.target.value })} className={field} />
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- invoices */

export function InvoiceChips({ files, compact = false }: { files: FileInfo[]; compact?: boolean }) {
  const [preview, setPreview] = useState<FileInfo | null>(null);

  if (!files.length) {
    return <span className="text-xs font-semibold text-amber-600">No invoice</span>;
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {files.map((file) => (
        <button
          key={file.id}
          type="button"
          onClick={() => setPreview(file)}
          title={`Preview ${file.name}`}
          className="inline-flex max-w-[12rem] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3A5A78] hover:border-[#3A5A78] hover:bg-[#F5F8FB]"
        >
          {compact ? <FiEye aria-hidden="true" /> : <FiFileText aria-hidden="true" className="shrink-0" />}
          <span className="truncate">{compact ? 'View' : file.name}</span>
        </button>
      ))}
      {preview && <FilePreviewModal file={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

export function InvoiceRow({ file, onRemove }: { file: FileInfo; onRemove?: () => void }) {
  const [preview, setPreview] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F8FB] px-3 py-2.5">
      <FiFileText aria-hidden="true" className="shrink-0 text-[#3A5A78]" />
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">{file.name}</span>
      <button type="button" onClick={() => setPreview(true)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#3A5A78] hover:bg-slate-50">
        Preview
      </button>
      <FileDownloadButton file={file} />
      {onRemove && (
        <button type="button" onClick={onRemove} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50">
          Remove
        </button>
      )}
      {preview && <FilePreviewModal file={file} onClose={() => setPreview(false)} />}
    </div>
  );
}
