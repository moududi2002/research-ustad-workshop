// src/app/fc-batch01/class-05/page.tsx

import type { Metadata } from 'next';
import FcDeck from '@/components/fc-batch01/deck/FcDeck';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { class05Meta, class05Slides } from '@/data/fc-batch01';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = {
  title: `${class05Meta.session}: ${class05Meta.title}`,
  description: `${class05Meta.course} · ${class05Meta.batch} — ${class05Meta.title}`,
};

// Admins and the teacher of this class only (checked on the server).
export default async function FcBatch01Class05Page() {
  const { cls } = await requireClass('class-05', 'open');
  return (
    <>
      <PresenterAccess allowed={cls.canOpen} />
      <FcDeck meta={class05Meta} slides={class05Slides} allowPrint={cls.canDownload} />
    </>
  );
}
