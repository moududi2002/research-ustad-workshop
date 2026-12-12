// src/app/fc-batch01/class-04/print/page.tsx

import type { Metadata } from 'next';
import FcPrintDeck from '@/components/fc-batch01/deck/FcPrintDeck';
import { requireClass } from '@/lib/fc-batch01/server-access';
import { class04Meta, class04Slides } from '@/data/fc-batch01';

export const metadata: Metadata = {
  title: `${class04Meta.session} (PDF): ${class04Meta.title}`,
  robots: { index: false },
};

// Admins, and enrolled students once the class is over (checked on the server).
export default async function FcBatch01Class04PrintPage() {
  await requireClass('class-04', 'download');
  return <FcPrintDeck meta={class04Meta} slides={class04Slides} />;
}
