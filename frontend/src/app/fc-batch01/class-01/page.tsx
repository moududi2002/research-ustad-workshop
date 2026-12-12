// src/app/fc-batch01/class-01/page.tsx

import type { Metadata } from 'next';
import FcDeck from '@/components/fc-batch01/deck/FcDeck';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { class01Meta, class01Slides } from '@/data/fc-batch01';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = {
  title: `${class01Meta.session}: ${class01Meta.title}`,
  description: `${class01Meta.course} · ${class01Meta.batch} — ${class01Meta.title}`,
};

// Admins and the teacher of this class only (checked on the server).
export default async function FcBatch01Class01Page() {
  const { cls } = await requireClass('class-01', 'open');
  return (
    <>
      <PresenterAccess allowed={cls.canOpen} />
      <FcDeck meta={class01Meta} slides={class01Slides} allowPrint={cls.canDownload} />
    </>
  );
}
