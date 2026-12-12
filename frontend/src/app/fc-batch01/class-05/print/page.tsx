// src/app/fc-batch01/class-05/print/page.tsx

import type { Metadata } from 'next';
import FcPrintDeck from '@/components/fc-batch01/deck/FcPrintDeck';
import { requireClass } from '@/lib/fc-batch01/server-access';
import { class05Meta, class05Slides } from '@/data/fc-batch01';

export const metadata: Metadata = {
  title: `${class05Meta.session} (PDF): ${class05Meta.title}`,
  robots: { index: false },
};

// Admins, and enrolled students once the class is over (checked on the server).
export default async function FcBatch01Class05PrintPage() {
  await requireClass('class-05', 'download');
  return <FcPrintDeck meta={class05Meta} slides={class05Slides} />;
}
