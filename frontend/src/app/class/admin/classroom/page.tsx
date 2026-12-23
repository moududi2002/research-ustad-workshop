// frontend/src/app/class/admin/classroom/page.tsx
//
// Classroom Management: live ice-breakers and activities of the
// Research Foundation Course classes (Admin / Super Admin).

import '@/app/fc-batch01/fc-batch01.css';
import AdminFrame from '@/components/class/admin/AdminFrame';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassroomAdmin from '@/components/fc-batch01/admin/ClassroomAdmin';
import { CLASSES } from '@/components/fc-batch01/admin/classTabs';
import { B02_CLASS_TABS } from '@/components/fc-batch01/admin/classTabsB02';
import { USA_CLASS_TABS, USA_DECK_SLIDES } from '@/components/usa-undergrad/adminTabs';
import ClassroomScope from '@/components/fc-batch01/theme/ClassroomTheme';
import { classroomFontClass } from '@/components/fc-batch01/theme/fonts';

// Live tabs per classroom course (keys of CLASSROOM_COURSES in the backend).
const COURSES = { 'fc-batch01': CLASSES, 'rfc-2026-batch-02': B02_CLASS_TABS, 'usa-undergrad-workshop': USA_CLASS_TABS };
const DECKS = { 'usa-undergrad-workshop': USA_DECK_SLIDES };

export default function ClassroomManagementPage() {
  return (
    <ClassGuard roles={['admin', 'super_admin']}>
      <AdminFrame>
        <ClassroomScope fontClass={classroomFontClass} className="rounded-2xl">
          <ClassroomAdmin courses={COURSES} decks={DECKS} />
        </ClassroomScope>
      </AdminFrame>
    </ClassGuard>
  );
}
