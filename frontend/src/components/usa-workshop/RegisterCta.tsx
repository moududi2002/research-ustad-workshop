// frontend/src/components/usa-workshop/RegisterCta.tsx
//
// Register buttons and dates of the workshop page. They follow the settings
// an admin saves in LMS Batch Management: before registration opens the
// button is off, then it leads to the registration form.

'use client';

import Link from 'next/link';
import { createContext, useContext, type ReactNode } from 'react';
import { FiArrowRight, FiCalendar } from 'react-icons/fi';

import {
  dhakaDate,
  useBatchSettings,
  type BatchSettings,
} from '@/components/batch-flow/RegistrationWindow';
import { USA_API } from '@/data/usaUndergradRegistration';
import { USA_WORKSHOP_PATH } from '@/data/usaUndergradWorkshop';

const SettingsContext = createContext<BatchSettings | null>(null);

/** Loads the settings once for every button and date on the page. */
export function WorkshopSettings({ children }: { children: ReactNode }) {
  const { settings } = useBatchSettings(USA_API);

  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

const closedForGood = (s: BatchSettings) => s.registration.closedReason === 'expired';

export function RegisterButton({ className = '', light = false }: { className?: string; light?: boolean }) {
  const settings = useContext(SettingsContext);
  const open = settings?.registration.isOpen ?? false;
  const look = `inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold ${
    light ? 'bg-[#C99589] text-[#263D55]' : 'bg-[#3A5A78] text-white'
  } ${className}`;

  if (!open) {
    return (
      <button type="button" disabled className={`cursor-not-allowed opacity-80 ${look}`}>
        {settings && closedForGood(settings) ? 'Registration closed' : 'Register Now'}
      </button>
    );
  }

  return (
    <Link
      href={`${USA_WORKSHOP_PATH}/register`}
      className={`${look} transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
        light ? 'hover:bg-[#F0C9BE] focus-visible:outline-white' : 'hover:bg-[#263D55] focus-visible:outline-[#3A5A78]'
      }`}
    >
      Register Now
      <FiArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

/** One line under the buttons: open until / opens on / opens soon / closed. */
export function RegistrationNote({ className = '' }: { className?: string }) {
  const settings = useContext(SettingsContext);

  // Keeps the line's height while loading.
  if (!settings) return <p className={className}>&nbsp;</p>;

  const { registration, dates } = settings;

  const text = registration.isOpen
    ? `Registration is open until ${dhakaDate(dates.registrationClosesAt)}.`
    : closedForGood(settings)
      ? 'Registration is closed. Follow Research Ustad for the next workshop.'
      : registration.closedReason === 'not_started'
        ? `Registration opens on ${dhakaDate(dates.registrationOpensAt, true)}.`
        : 'Registration opens soon.';

  return <p className={className}>{text}</p>;
}

export function SessionDate() {
  const settings = useContext(SettingsContext);

  if (!settings?.dates.courseStartAt) return null;

  return (
    <p className="mt-5 flex items-center gap-3 rounded-xl bg-[#F5F8FB] px-4 py-3 text-sm font-semibold text-[#263D55]">
      <FiCalendar aria-hidden="true" className="h-4 w-4 shrink-0 text-[#B07468]" />
      {dhakaDate(settings.dates.courseStartAt, true)} (Bangladesh time)
    </p>
  );
}
