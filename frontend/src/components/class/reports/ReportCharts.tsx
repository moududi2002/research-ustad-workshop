// frontend/src/components/class/reports/ReportCharts.tsx
//
// Small charts for the reports. Plain HTML / CSS, no chart library.

'use client';

export function Stat({
  label,
  value,
  hint,
  tone = 'normal',
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: 'normal' | 'warn' | 'good';
}) {
  const color = tone === 'warn' ? 'text-red-600' : tone === 'good' ? 'text-emerald-700' : 'text-[#263D55]';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-2 font-display text-3xl font-extrabold ${color}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function ChartCard({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
      <h3 className="font-display text-base font-extrabold text-[#263D55]">{title}</h3>
      {text && <p className="mt-1 text-xs text-slate-500">{text}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export const percentText = (value: number | null) => (value === null ? '—' : `${value}%`);

// Vertical bars. `value` of null = no data (empty slot).
export function ColumnChart({
  data,
  max = 100,
  unit = '%',
  lowBelow,
  ariaLabel,
}: {
  data: { label: string; value: number | null; title?: string }[];
  max?: number;
  unit?: string;
  // Bars below this value turn red (for example the 70% attendance line).
  lowBelow?: number;
  ariaLabel: string;
}) {
  const top = Math.max(max, ...data.map((d) => d.value ?? 0), 1);

  return (
    <div className="overflow-x-auto" role="img" aria-label={ariaLabel}>
      <div className="flex h-44 min-w-full items-end justify-start gap-2" style={{ minWidth: `${data.length * 44}px` }}>
        {data.map((item, index) => {
          const low = lowBelow !== undefined && item.value !== null && item.value < lowBelow;
          const height = item.value === null ? 0 : Math.max((item.value / top) * 100, item.value > 0 ? 3 : 0);

          return (
            <div key={`${item.label}-${index}`} className="flex h-full min-w-[36px] max-w-[88px] flex-1 flex-col items-center justify-end" title={item.title ?? `${item.label}: ${item.value ?? 'no data'}${item.value === null ? '' : unit}`}>
              <span className="mb-1 text-[11px] font-bold text-slate-600">
                {item.value === null ? '—' : `${item.value}${unit === '%' ? '%' : ''}`}
              </span>
              <div className="flex w-full flex-1 items-end">
                <div className={`w-full rounded-t-md ${low ? 'bg-red-400' : 'bg-[#3A5A78]'}`} style={{ height: `${height}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex justify-start gap-2" style={{ minWidth: `${data.length * 44}px` }}>
        {data.map((item, index) => (
          <span key={`${item.label}-${index}`} className="min-w-[36px] max-w-[88px] flex-1 truncate text-center text-[11px] text-slate-500" title={item.label}>
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// Horizontal bars for a handful of groups (for example 0–39%, 40–59% ...).
export function BucketBars({
  data,
  tones,
}: {
  data: { label: string; count: number }[];
  tones?: string[];
}) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const biggest = Math.max(...data.map((d) => d.count), 1);

  if (total === 0) return <p className="text-sm text-slate-400">Nothing to show yet.</p>;

  return (
    <ul className="space-y-3">
      {data.map((item, index) => (
        <li key={item.label} className="flex items-center gap-3 text-sm">
          <span className="w-20 shrink-0 text-xs font-semibold text-slate-600">{item.label}</span>
          <div className="h-5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full ${tones?.[index] ?? 'bg-[#3A5A78]'}`} style={{ width: `${(item.count / biggest) * 100}%` }} />
          </div>
          <span className="w-16 shrink-0 text-right text-xs font-bold text-slate-700">
            {item.count} <span className="font-normal text-slate-400">({Math.round((item.count / total) * 100)}%)</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// Colours for the four result / attendance groups, worst to best.
export const BUCKET_TONES = ['bg-red-400', 'bg-amber-400', 'bg-sky-500', 'bg-emerald-500'];