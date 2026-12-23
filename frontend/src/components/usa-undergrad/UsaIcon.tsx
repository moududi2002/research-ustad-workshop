// src/components/usa-undergrad/UsaIcon.tsx
//
// Two-tone icons of the workshop slides (Phosphor, from react-icons).

import type { IconType } from 'react-icons';
import {
  PiAirplaneTiltDuotone, PiBackpackDuotone, PiBankDuotone, PiBookOpenTextDuotone, PiBrainDuotone, PiBrowserDuotone,
  PiBuildingsDuotone, PiCalendarCheckDuotone, PiCertificateDuotone, PiChalkboardTeacherDuotone, PiChartLineUpDuotone,
  PiCheckCircleDuotone, PiCoinsDuotone, PiCompassDuotone, PiEnvelopeSimpleDuotone, PiExamDuotone, PiEyeDuotone,
  PiFileTextDuotone, PiFilesDuotone, PiFingerprintDuotone, PiGlobeDuotone, PiGraduationCapDuotone, PiHandHeartDuotone,
  PiHandshakeDuotone, PiHourglassDuotone, PiHouseDuotone, PiIdentificationCardDuotone, PiMagnifyingGlassDuotone,
  PiMapPinDuotone, PiMedalDuotone, PiMoneyDuotone, PiPaperPlaneTiltDuotone, PiPathDuotone, PiPenNibDuotone,
  PiPlantDuotone, PiReceiptDuotone, PiScalesDuotone, PiScrollDuotone, PiSparkleDuotone, PiStarDuotone,
  PiStudentDuotone, PiTargetDuotone, PiTranslateDuotone, PiTrophyDuotone, PiUserCircleDuotone, PiUsersThreeDuotone,
  PiWalletDuotone,
} from 'react-icons/pi';
import type { UsaIconName } from '@/data/usa-undergrad/slides';

/** Phosphor has no passport: drawn in the same two-tone style. */
const Passport: IconType = ({ className }) => (
  <svg viewBox="0 0 256 256" className={className} fill="none" stroke="currentColor" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" width="1em" height="1em">
    <rect x="48" y="28" width="160" height="200" rx="16" fill="currentColor" opacity={0.2} stroke="none" />
    <rect x="48" y="28" width="160" height="200" rx="16" />
    <circle cx="128" cy="110" r="38" />
    <path d="M90 110h76M128 72c-22 24-22 52 0 76 22-24 22-52 0-76M96 188h64" />
  </svg>
);

const ICONS: Record<UsaIconName, IconType> = {
  academic: PiGraduationCapDuotone,
  activities: PiMedalDuotone,
  aid: PiHandHeartDuotone,
  backpack: PiBackpackDuotone,
  bank: PiBankDuotone,
  book: PiBookOpenTextDuotone,
  brain: PiBrainDuotone,
  browser: PiBrowserDuotone,
  building: PiBuildingsDuotone,
  calendar: PiCalendarCheckDuotone,
  certificate: PiCertificateDuotone,
  chart: PiChartLineUpDuotone,
  check: PiCheckCircleDuotone,
  coins: PiCoinsDuotone,
  community: PiUsersThreeDuotone,
  compass: PiCompassDuotone,
  english: PiTranslateDuotone,
  essay: PiPenNibDuotone,
  exam: PiExamDuotone,
  eye: PiEyeDuotone,
  files: PiFilesDuotone,
  finger: PiFingerprintDuotone,
  foundation: PiHandshakeDuotone,
  globe: PiGlobeDuotone,
  growth: PiPlantDuotone,
  hourglass: PiHourglassDuotone,
  house: PiHouseDuotone,
  id: PiIdentificationCardDuotone,
  letter: PiEnvelopeSimpleDuotone,
  location: PiMapPinDuotone,
  medal: PiMedalDuotone,
  money: PiMoneyDuotone,
  passport: Passport,
  path: PiPathDuotone,
  plane: PiAirplaneTiltDuotone,
  receipt: PiReceiptDuotone,
  resume: PiFileTextDuotone,
  scales: PiScalesDuotone,
  search: PiMagnifyingGlassDuotone,
  send: PiPaperPlaneTiltDuotone,
  spark: PiSparkleDuotone,
  star: PiStarDuotone,
  student: PiStudentDuotone,
  target: PiTargetDuotone,
  teacher: PiChalkboardTeacherDuotone,
  transcript: PiScrollDuotone,
  trophy: PiTrophyDuotone,
  user: PiUserCircleDuotone,
  wallet: PiWalletDuotone,
};

export default function UsaIcon({ name, className }: { name: UsaIconName; className?: string }) {
  const Cmp = ICONS[name];
  return <Cmp className={className} aria-hidden />;
}
