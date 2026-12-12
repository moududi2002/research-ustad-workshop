// src/app/fc-batch01/class-03/print/page.tsx

import type { Metadata } from 'next';
import FcPrintDeck from '@/components/fc-batch01/deck/FcPrintDeck';
import { requireClass } from '@/lib/fc-batch01/server-access';
import { class03Meta, class03Slides } from '@/data/fc-batch01';

export const metadata: Metadata = {
  title: `${class03Meta.session} (PDF): ${class03Meta.title}`,
  robots: { index: false },
};

// Admins, and enrolled students once the class is over (checked on the server).
export default async function FcBatch01Class03PrintPage() {
  await requireClass('class-03', 'download');
  return <FcPrintDeck meta={class03Meta} slides={class03Slides} />;
}
