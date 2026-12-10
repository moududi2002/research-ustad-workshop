// frontend/src/components/class/shared/PerformanceChart.tsx
//
// Percent of every marked exam and assignment over time, with the class
// average when it is known. Plain SVG (no chart library).

'use client';

import type { TimelineItem } from '@/lib/class/classPerformanceApi';

const W = 640;
const H = 240;
const PAD = { top: 16, right: 40, bottom: 34, left: 44 };

const short = (title: string) => (title.length > 12 ? `${title.slice(0, 11)}…` : title);

export default function PerformanceChart({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) {
    return (
      <p data-testid="perf-empty" className="rounded-xl bg-[#F5F8FB] p-6 text-center text-sm text-slate-500">
        Nothing has been marked yet, so there is no history to draw.
      </p>
    );
  }

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (items.length === 1 ? innerW / 2 : (innerW * i) / (items.length - 1));
  const y = (percent: number) => PAD.top + innerH - (Math.max(0, Math.min(100, percent)) / 100) * innerH;

  const mine = items.map((item, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(item.percent).toFixed(1)}`).join(' ');

  // The class line is drawn through the points that have an average.
  const avgPoints = items.map((item, i) => (item.classAverage === null ? null : { i, v: item.classAverage }));
  const avg = avgPoints
    .filter((p): p is { i: number; v: number } => p !== null)
    .map((p, n) => `${n === 0 ? 'M' : 'L'}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`)
    .join(' ');

  const label = `Marks over time: ${items.map((i) => `${i.title} ${i.percent}%`).join(', ')}`;
  // Few points: show the title under each. Many: just the number.
  const showTitles = items.length <= 6;

  return (
    <div className="overflow-x-auto">
      <svg
        data-testid="perf-chart"
        role="img"
        aria-label={label}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full min-w-[420px]"
      >
        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(tick)} y2={y(tick)} stroke="#E2E8F0" strokeWidth="1" />
            <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="#94A3B8">{tick}%</text>
          </g>
        ))}

        {avg && <path d={avg} fill="none" stroke="#D79A89" strokeWidth="2" strokeDasharray="6 5" />}
        <path d={mine} fill="none" stroke="#3A5A78" strokeWidth="2.5" strokeLinejoin="round" />

        {avgPoints.map((p) => p && (
          <circle key={`a${p.i}`} cx={x(p.i)} cy={y(p.v)} r="3.5" fill="#fff" stroke="#D79A89" strokeWidth="2" />
        ))}

        {items.map((item, i) => (
          <g key={`${item.kind}-${item.id}`}>
            {item.kind === 'exam' ? (
              <circle cx={x(i)} cy={y(item.percent)} r="5.5" fill="#3A5A78" stroke="#fff" strokeWidth="2" />
            ) : (
              <rect x={x(i) - 5} y={y(item.percent) - 5} width="10" height="10" rx="2" fill="#263D55" stroke="#fff" strokeWidth="2" transform={`rotate(45 ${x(i)} ${y(item.percent)})`} />
            )}
            <title>{`${item.title}: ${item.earned}/${item.total} (${item.percent}%)${item.classAverage !== null ? `, class average ${item.classAverage}%` : ''}`}</title>
            <text x={x(i)} y={H - 12} textAnchor="middle" fontSize="11" fill="#64748B">{showTitles ? short(item.title) : i + 1}</text>
          </g>
        ))}
      </svg>

      <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full bg-[#3A5A78]" /> Exam</span>
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rotate-45 rounded-sm bg-[#263D55]" /> Assignment</span>
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-0 w-5 border-t-2 border-dashed border-[#D79A89]" /> Class average</span>
      </p>
    </div>
  );
}