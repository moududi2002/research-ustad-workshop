// src/components/fc-batch01/slides/layouts/class-04/C4Icons.tsx
'use client';

import {
  FiActivity,
  FiBarChart2,
  FiCode,
  FiCpu,
  FiDatabase,
  FiEye,
  FiGlobe,
  FiHeart,
  FiImage,
  FiLayers,
  FiLock,
  FiMail,
  FiMap,
  FiMessageSquare,
  FiMic,
  FiSearch,
  FiShield,
  FiThumbsUp,
  FiTruck,
} from 'react-icons/fi';
import type { IconType } from 'react-icons';
import type { C4Icon } from '@/data/fc-batch01/class-04/slide-types';

const MAP: Record<C4Icon, IconType> = {
  image: FiImage,
  mail: FiMail,
  shield: FiShield,
  heart: FiHeart,
  cpu: FiCpu,
  eye: FiEye,
  mic: FiMic,
  message: FiMessageSquare,
  map: FiMap,
  thumbs: FiThumbsUp,
  truck: FiTruck,
  activity: FiActivity,
  lock: FiLock,
  database: FiDatabase,
  chart: FiBarChart2,
  layers: FiLayers,
  code: FiCode,
  search: FiSearch,
  globe: FiGlobe,
};

export function C4Glyph({ name, className }: { name: C4Icon | string; className?: string }) {
  const I = MAP[name as C4Icon] ?? FiCpu;
  return <I className={className} aria-hidden />;
}

/** Research Ustad palette used across Class 04 visuals. */
export const C4 = {
  primary: '#3A5A78',
  secondary: '#C99589',
  support: '#333456',
  light: '#F5F8FB',
  soft: '#5E7F99',
  good: '#2F7D62',
  bad: '#B0574A',
} as const;
