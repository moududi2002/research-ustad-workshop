// src/app/fc-batch01/class-03/page.tsx

import type { Metadata } from 'next';
import FcDeck from '@/components/fc-batch01/deck/FcDeck';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { class03Meta, class03Slides } from '@/data/fc-batch01';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = {
  title: `${class03Meta.session}: ${class03Meta.title}`,
  description: `${class03Meta.course} · ${class03Meta.batch} — ${class03Meta.title}`,
};

// Admins and the teacher of this class only (checked on the server).
export default async function FcBatch01Class03Page() {
  const { cls } = await requireClass('class-03', 'open');
  return (
    <>
      <PresenterAccess allowed={cls.canOpen} />
      <FcDeck meta={class03Meta} slides={class03Slides} allowPrint={cls.canDownload} />
    </>
  );
}
