// src/app/fc-batch01/class-01/print/page.tsx

import type { Metadata } from 'next';
import FcPrintDeck from '@/components/fc-batch01/deck/FcPrintDeck';
import { requireClass } from '@/lib/fc-batch01/server-access';
import { class01Meta, class01Slides } from '@/data/fc-batch01';

export const metadata: Metadata = {
  title: `${class01Meta.session} (PDF): ${class01Meta.title}`,
  robots: { index: false },
};

// Admins, and enrolled students once the class is over (checked on the server).
export default async function FcBatch01Class01PrintPage() {
  await requireClass('class-01', 'download');
  return <FcPrintDeck meta={class01Meta} slides={class01Slides} />;
}
