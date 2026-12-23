// frontend/src/components/batch-flow/RegistrationWindow.tsx
//
// Live course settings for a batch page (fee, dates, open / closed) and the
// banner that tells a visitor where registration stands right now.
// Everything comes from the settings the admin edits in Batch Management.

'use client';

import { useCallback, useEffect, useState } from 'react';
import { FiAlertCircle, FiClock, FiZap } from 'react-icons/fi';

export type BatchSettings = {
  courseName: string;
  batchName: string;
  pricing: {
    currency: string;
    earlyBirdFee: number;
    regularFee: number;
    currentFee: number;
    originalPrice: number;
    pricingType: 'early_bird' | 'regular' | string;
  };
  dates: {
    registrationOpensAt?: string | null;
    // null = not announced yet (Workshop-02).
    earlyBirdEndsAt: string | null;
    registrationClosesAt: string | null;
    courseStartAt: string | null;
  };
  registration: {
    isOpen: boolean;
    closedReason: 'manually_disabled' | 'expired' | 'not_started' | string | null;
  };
};

export const money = (amount: number) =>
  `৳${Number(amount || 0).toLocaleString('en-BD')}`;

// "25 December 2026" / "25 December 2026, 12:00 AM" in Bangladesh time.
export function dhakaDate(value?: string | null, withTime = false) {
  if (!value) return 'To be announced';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'To be announced';

  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit', hour12: true } : {}),
    timeZone: 'Asia/Dhaka',
  });
}

/** Loads the settings; loads them again when registration opens or a deadline passes. */
export function useBatchSettings(api: string) {
  const [settings, setSettings] = useState<BatchSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`${api}/settings`, { cache: 'no-store' });

      if (!response.ok) throw new Error('Unable to load course information');

      setSettings(await response.json());
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  // Refresh right after the next date that changes the page (opening,
  // Early Bird end, closing), if it is within the next 24 hours.
  useEffect(() => {
    if (!settings) return;

    const now = Date.now();
    const next = [
      settings.dates.registrationOpensAt,
      settings.dates.earlyBirdEndsAt,
      settings.dates.registrationClosesAt,
    ]
      .map((value) => (value ? new Date(value).getTime() : NaN))
      .filter((time) => Number.isFinite(time) && time > now)
      .sort((a, b) => a - b)[0];

    if (!next || next - now > 24 * 60 * 60 * 1000) return;

    const timer = window.setTimeout(() => void load(), next - now + 1500);

    return () => window.clearTimeout(timer);
  }, [settings, load]);

  return { settings, loading, failed, reload: load };
}

/** Days / hours / minutes / seconds left until target (null when passed). */
export function useCountdown(target?: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return;

    const timer = window.setInterval(() => setNow(Date.now()), 1000);

    return () => window.clearInterval(timer);
  }, [target]);

  if (!target) return null;

  const left = new Date(target).getTime() - now;

  if (!Number.isFinite(left) || left <= 0) return null;

  return {
    days: Math.floor(left / 86_400_000),
    hours: Math.floor((left / 3_600_000) % 24),
    minutes: Math.floor((left / 60_000) % 60),
    seconds: Math.floor((left / 1000) % 60),
  };
}

function Countdown({ target, tone }: { target: string | null; tone: 'light' | 'dark' }) {
  const left = useCountdown(target);

  if (!left) return null;

  const cells = [
    { label: 'Days', value: left.days },
    { label: 'Hours', value: left.hours },
    { label: 'Min', value: left.minutes },
    { label: 'Sec', value: left.seconds },
  ];

  return (
    <div className="mt-4 flex gap-2" aria-label="Time left">
      {cells.map((cell) => (
        <span
          key={cell.label}
          className={`min-w-14 rounded-xl px-2 py-2 text-center ${
            tone === 'dark' ? 'bg-white/10 text-white' : 'bg-white text-[#263D55] ring-1 ring-inset ring-slate-200'
          }`}
        >
          <span className="block font-display text-xl font-extrabold tabular-nums leading-none">
            {String(cell.value).padStart(2, '0')}
          </span>
          <span className={`mt-1 block text-[10px] font-semibold uppercase tracking-wider ${tone === 'dark' ? 'text-slate-300' : 'text-slate-500'}`}>
            {cell.label}
          </span>
        </span>
      ))}
    </div>
  );
}

/** Where registration stands: opens soon / Early Bird / closing / closed. */
export function RegistrationStatusBanner({
  settings,
  tone = 'light',
}: {
  settings: BatchSettings;
  tone?: 'light' | 'dark';
}) {
  const { registration, dates, pricing } = settings;
  const dark = tone === 'dark';

  if (!registration.isOpen) {
    const notStarted = registration.closedReason === 'not_started';

    return (
      <div
        role="status"
        className={`rounded-2xl border p-5 text-sm leading-7 ${
          dark
            ? 'border-amber-200/25 bg-amber-200/10 text-amber-50'
            : notStarted
              ? 'border-[#3A5A78]/20 bg-[#F0F5F8] text-[#263D55]'
              : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}
      >
        <p className="flex items-center gap-2 font-bold">
          {notStarted ? <FiClock aria-hidden="true" /> : <FiAlertCircle aria-hidden="true" />}
          {notStarted
            ? `Registration opens on ${dhakaDate(dates.registrationOpensAt, true)}`
            : `Registration for ${settings.batchName} is closed.`}
        </p>
        {notStarted && dates.registrationOpensAt && (
          <Countdown target={dates.registrationOpensAt} tone={tone} />
        )}
        {!notStarted && (
          <p className="mt-1">Follow Research Ustad for the next batch announcement.</p>
        )}
      </div>
    );
  }

  const earlyBird = pricing.pricingType === 'early_bird';

  return (
    <div
      role="status"
      className={`rounded-2xl border p-5 text-sm leading-7 ${
        dark ? 'border-white/15 bg-white/10 text-white' : 'border-emerald-200 bg-emerald-50 text-emerald-900'
      }`}
    >
      <p className="flex items-center gap-2 font-bold">
        <FiZap aria-hidden="true" />
        {earlyBird
          ? `Early Bird fee ${money(pricing.currentFee)}${dates.earlyBirdEndsAt ? ` ends ${dhakaDate(dates.earlyBirdEndsAt, true)}` : ''}`
          : `Registration closes ${dhakaDate(dates.registrationClosesAt, true)}`}
      </p>
      <Countdown target={earlyBird ? dates.earlyBirdEndsAt : dates.registrationClosesAt} tone={tone} />
    </div>
  );
}
