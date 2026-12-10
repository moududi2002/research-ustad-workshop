// frontend/src/components/class/assess/MonitorLogPanel.tsx
//
// What the browser reported during an exam: times the student left the page,
// copied or pasted. It is a record, not proof: a teacher decides what it means.

'use client';

import { FiAlertTriangle, FiEye } from 'react-icons/fi';

import { awayText } from '@/lib/class/classPerformanceApi';
import type { MonitorEventType, MonitorLog } from '@/lib/class/classAssessApi';
import { formatDhaka } from '@/lib/class/dhakaTime';

export const MONITOR_LABEL: Record<MonitorEventType, string> = {
  tab_hidden: 'Switched tab / minimised',
  window_blur: 'Went to another window',
  fullscreen_exit: 'Left full screen',
  copy: 'Copied',
  paste: 'Pasted',
  cut: 'Cut',
  context_menu: 'Right-click menu',
  back: 'Came back',
  resume: 'Opened the exam again',
};

export default function MonitorLogPanel({
  monitor,
  closedByMonitor,
}: {
  monitor: MonitorLog | null;
  closedByMonitor: boolean;
}) {
  if (!monitor) return null;

  const copyPaste = (monitor.counts.copy ?? 0) + (monitor.counts.paste ?? 0) + (monitor.counts.cut ?? 0);
  const clean = monitor.violations === 0 && copyPaste === 0 && (monitor.counts.resume ?? 0) === 0;

  return (
    <section
      data-testid="monitor-panel"
      className={`rounded-2xl border p-4 ${monitor.violations > 0 || closedByMonitor ? 'border-amber-300 bg-amber-50/60' : 'border-slate-200 bg-white'}`}
    >
      <h3 className="flex items-center gap-2 text-sm font-bold text-[#263D55]">
        {monitor.violations > 0 || closedByMonitor ? <FiAlertTriangle aria-hidden="true" className="text-amber-600" /> : <FiEye aria-hidden="true" className="text-[#3A5A78]" />}
        Exam monitoring
      </h3>

      {closedByMonitor && (
        <p className="mt-2 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-900">
          The exam was submitted automatically because the student left it {monitor.limit} times. Only the answers saved until then were marked.
        </p>
      )}

      <p className="mt-2 text-sm text-slate-700">
        Left the page <strong>{monitor.violations}</strong> time{monitor.violations === 1 ? '' : 's'}
        {monitor.awaySeconds > 0 && <> · away for <strong>{awayText(monitor.awaySeconds)}</strong></>}
        {copyPaste > 0 && <> · copied / pasted <strong>{copyPaste}</strong> time{copyPaste === 1 ? '' : 's'}</>}
        {(monitor.counts.resume ?? 0) > 0 && <> · reopened <strong>{monitor.counts.resume}</strong> time{monitor.counts.resume === 1 ? '' : 's'}</>}
        {clean && ' · nothing unusual was recorded.'}
      </p>

      {monitor.events.length > 0 && (
        <details className="mt-3 rounded-xl border border-slate-200 bg-white">
          <summary className="cursor-pointer px-3 py-2 text-xs font-bold text-[#3A5A78]">Event log ({monitor.events.length}, newest first)</summary>
          <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100 text-xs">
            {monitor.events.map((event, index) => (
              <li key={index} className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
                <span className="font-semibold text-slate-700">
                  {MONITOR_LABEL[event.type] ?? event.type}
                  {event.seconds ? ` (${awayText(event.seconds)} away)` : ''}
                </span>
                <span className="text-slate-400">{formatDhaka(event.at)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="mt-3 text-[11px] leading-4 text-slate-500">
        The browser reports these. A bad connection or a pop-up can also cause them, and someone who really wants to can avoid being recorded. Use it as a hint, not as proof.
      </p>
    </section>
  );
}