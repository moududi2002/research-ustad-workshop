// src/app/classroom/undergraduate-usa/workshop/class-01/page.tsx — slides of the workshop

import type { Metadata } from 'next';
import FcDeck from '@/components/fc-batch01/deck/FcDeck';
import PresenterAccess from '@/components/fc-batch01/theme/PresenterAccess';
import { USA_CLASSROOM_BASE, USA_CLASSROOM_KEY, USA_CLASS_SLUG } from '@/data/usa-undergrad/activities';
import { USA_META, usaDeck } from '@/data/usa-undergrad/slides';
import { requireClass } from '@/lib/fc-batch01/server-access';

export const metadata: Metadata = { title: 'Slides: Undergraduate Study in the USA', robots: { index: false } };

// Admins and the teacher of this session only (checked on the server).
export default async function UsaWorkshopSlidesPage() {
  const { access, cls } = await requireClass(USA_CLASS_SLUG, 'open', USA_CLASSROOM_KEY, USA_CLASSROOM_BASE);
  const slides = usaDeck(access.deck?.hiddenSlides);
  return (
    <>
      <PresenterAccess allowed={cls.canOpen} />
      <FcDeck
        meta={USA_META}
        slides={slides}
        allowPrint={cls.canDownload}
        calm={access.deck?.motion === 'calm'}
        isAdmin={access.role === 'admin' || access.role === 'super_admin'}
        minutes={access.deck?.slideTimer === false ? undefined : slides.map((s) => s.minutes)}
      />
    </>
  );
}
