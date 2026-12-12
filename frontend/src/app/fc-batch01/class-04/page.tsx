// src/app/fc-batch01/class-04/page.tsx

import type { Metadata } from 'next';
import FcDeck from '@/components/fc-batch01/deck/FcDeck';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { class04Meta, class04Slides } from '@/data/fc-batch01';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = {
  title: `${class04Meta.session}: ${class04Meta.title}`,
  description: `${class04Meta.course} · ${class04Meta.batch} — ${class04Meta.title}`,
};

// Admins and the teacher of this class only (checked on the server).
export default async function FcBatch01Class04Page() {
  const { cls } = await requireClass('class-04', 'open');
  return (
    <>
      <PresenterAccess allowed={cls.canOpen} />
      <FcDeck meta={class04Meta} slides={class04Slides} allowPrint={cls.canDownload} />
    </>
  );
}
