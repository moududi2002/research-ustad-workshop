// src/app/fc-batch01/class-02/page.tsx

import type { Metadata } from 'next';
import FcDeck from '@/components/fc-batch01/deck/FcDeck';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { class02Meta, class02Slides } from '@/data/fc-batch01';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = {
  title: `${class02Meta.session}: ${class02Meta.title}`,
  description: `${class02Meta.course} · ${class02Meta.batch} — ${class02Meta.title}`,
};

// Admins and the teacher of this class only (checked on the server).
export default async function FcBatch01Class02Page() {
  const { cls } = await requireClass('class-02', 'open');
  return (
    <>
      <PresenterAccess allowed={cls.canOpen} />
      <FcDeck meta={class02Meta} slides={class02Slides} allowPrint={cls.canDownload} />
    </>
  );
}
