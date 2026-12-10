// backend/src/class/utils/class-proctor-helpers.ts
//
// Exam monitoring: the browser reports when a student leaves the exam page,
// copies or pastes. The server only counts and keeps a short log. It cannot
// stop cheating, it makes it visible to the teacher.

import { ProctorEvent, ProctorEventType, ProctorLog } from '../types/class-assess.types';

// What the browser may report.
export const CLIENT_PROCTOR_TYPES = [
  'tab_hidden', // the tab was switched or the window minimised
  'window_blur', // the exam window lost focus (another window)
  'fullscreen_exit', // the student left full screen mode
  'copy',
  'paste',
  'cut',
  'context_menu',
  'back', // the student came back (carries the seconds away)
] as const;

// Counted towards the automatic submit limit.
export const VIOLATION_TYPES: ProctorEventType[] = ['tab_hidden', 'window_blur', 'fullscreen_exit'];

export const MAX_EVENTS_KEPT = 100;
export const MAX_AWAY_SECONDS = 3600;
export const MAX_VIOLATION_LIMIT = 20;

const KNOWN = new Set<string>([...CLIENT_PROCTOR_TYPES, 'resume']);

export const emptyLog = (): ProctorLog => ({ counts: {}, violations: 0, awaySeconds: 0, events: [] });

export const isViolation = (type: string) => (VIOLATION_TYPES as string[]).includes(type);

// The log after the new events. The time is the server's, the browser clock
// is not trusted.
export function applyEvents(
  log: ProctorLog | undefined,
  incoming: { type: string; seconds?: number }[],
  now: Date,
): ProctorLog {
  const next: ProctorLog = {
    counts: { ...(log?.counts ?? {}) },
    violations: log?.violations ?? 0,
    awaySeconds: log?.awaySeconds ?? 0,
    events: [...(log?.events ?? [])],
  };

  for (const item of incoming) {
    if (!KNOWN.has(item.type)) continue;

    const type = item.type as ProctorEventType;
    const seconds =
      type === 'back' && Number.isFinite(item.seconds)
        ? Math.max(0, Math.min(MAX_AWAY_SECONDS, Math.round(item.seconds as number)))
        : undefined;

    next.counts[type] = (next.counts[type] ?? 0) + 1;

    if (isViolation(type)) next.violations += 1;
    if (seconds) next.awaySeconds += seconds;

    const event: ProctorEvent = { at: now, type, ...(seconds ? { seconds } : {}) };

    next.events.push(event);
  }

  // The newest events are kept.
  if (next.events.length > MAX_EVENTS_KEPT) {
    next.events = next.events.slice(-MAX_EVENTS_KEPT);
  }

  return next;
}

// The short summary the teacher sees in the list.
export function proctorSummary(log?: ProctorLog | null) {
  if (!log) return null;

  return {
    violations: log.violations,
    awaySeconds: log.awaySeconds,
    copyPaste: (log.counts.copy ?? 0) + (log.counts.paste ?? 0) + (log.counts.cut ?? 0),
    resumes: log.counts.resume ?? 0,
  };
}