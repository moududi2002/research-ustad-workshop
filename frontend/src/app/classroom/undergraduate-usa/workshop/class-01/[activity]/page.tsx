// src/app/classroom/undergraduate-usa/workshop/class-01/[activity]/page.tsx
//
// Phone pages opened from the QR codes (activity-1 … activity-4), no login.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SurveyStudent from '@/components/usa-undergrad/live/SurveyStudent';
import WallStudent from '@/components/usa-undergrad/live/WallStudent';
import {
  USA_ACTIONS,
  USA_ACTIVITIES,
  USA_DECK_PATH,
  USA_PROFILE,
  USA_QUESTIONS,
} from '@/data/usa-undergrad/activities';

type Props = { params: Promise<{ activity: string }> };

const find = async (params: Props['params']) => {
  const { activity } = await params;
  return USA_ACTIVITIES.find((a) => a.joinPath === `${USA_DECK_PATH}/${activity}`);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await find(params);
  return a ? { title: `${a.label}: Undergraduate Study in the USA`, robots: { index: false } } : {};
}

export default async function UsaStudentPage({ params }: Props) {
  const a = await find(params);
  if (!a) notFound();
  if (a === USA_ACTIONS || a === USA_QUESTIONS) return <WallStudent activity={a} />;
  return <SurveyStudent activity={a} plan={a === USA_PROFILE} />;
}
