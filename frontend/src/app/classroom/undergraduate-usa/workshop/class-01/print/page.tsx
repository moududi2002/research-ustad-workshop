// src/app/classroom/undergraduate-usa/workshop/class-01/print/page.tsx

import type { Metadata } from 'next';
import FcPrintDeck from '@/components/fc-batch01/deck/FcPrintDeck';
import { USA_CLASSROOM_BASE, USA_CLASSROOM_KEY, USA_CLASS_SLUG } from '@/data/usa-undergrad/activities';
import { USA_META, usaDeck } from '@/data/usa-undergrad/slides';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = { title: 'Undergraduate Study in the USA (PDF)', robots: { index: false } };

// Admins, and enrolled students once the workshop is over (checked on the server).
export default async function UsaWorkshopPrintPage() {
  const { access } = await requireClass(USA_CLASS_SLUG, 'download', USA_CLASSROOM_KEY, USA_CLASSROOM_BASE);
  return <FcPrintDeck meta={USA_META} slides={usaDeck(access.deck?.hiddenSlides)} />;
}
