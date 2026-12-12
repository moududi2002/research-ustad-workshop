// src/components/fc-batch01/slides/primitives/Icon.tsx

import {
  FiAlertTriangle,
  FiAward,
  FiBarChart2,
  FiBookOpen,
  FiBriefcase,
  FiCheckCircle,
  FiClock,
  FiCompass,
  FiCpu,
  FiDatabase,
  FiEdit3,
  FiEye,
  FiFlag,
  FiGlobe,
  FiHeart,
  FiLayers,
  FiLink,
  FiLock,
  FiMap,
  FiRepeat,
  FiSearch,
  FiSend,
  FiShield,
  FiStar,
  FiTarget,
  FiTrendingUp,
  FiUsers,
  FiZap,
} from 'react-icons/fi';
import type { IconType } from 'react-icons';
import type { FcIconName } from '@/data/fc-batch01/types';

/** Flask is not in Feather — a tiny inline icon keeps the set consistent. */
const FiFlask: IconType = (props) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    width="1em"
    height="1em"
    {...props}
  >
    <path d="M9 3h6M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.6L14 9.5V3" />
    <path d="M7.5 15h9" />
  </svg>
);

/** Light bulb — also missing from Feather. */
const FiBulb: IconType = (props) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    width="1em"
    height="1em"
    {...props}
  >
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z" />
  </svg>
);

const ICONS: Record<FcIconName, IconType> = {
  spark: FiZap,
  target: FiTarget,
  search: FiSearch,
  chart: FiBarChart2,
  bulb: FiBulb,
  book: FiBookOpen,
  briefcase: FiBriefcase,
  globe: FiGlobe,
  heart: FiHeart,
  users: FiUsers,
  layers: FiLayers,
  shield: FiShield,
  check: FiCheckCircle,
  repeat: FiRepeat,
  compass: FiCompass,
  edit: FiEdit3,
  send: FiSend,
  database: FiDatabase,
  flask: FiFlask,
  award: FiAward,
  clock: FiClock,
  alert: FiAlertTriangle,
  cpu: FiCpu,
  flag: FiFlag,
  map: FiMap,
  lock: FiLock,
  link: FiLink,
  eye: FiEye,
  trending: FiTrendingUp,
  star: FiStar,
};

export default function Icon({
  name,
  className,
}: {
  name: FcIconName;
  className?: string;
}) {
  const Cmp = ICONS[name];
  return <Cmp className={className} aria-hidden />;
}
