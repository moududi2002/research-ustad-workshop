// frontend/src/app/class/student/class-activity/page.tsx

import '@/app/fc-batch01/fc-batch01.css';
import { Suspense } from 'react';

import StudentClassActivity from '@/components/class/activity/StudentClassActivity';
import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassroomFrame from '@/components/class/classroom/ClassroomFrame';
import ClassroomScope from '@/components/fc-batch01/theme/ClassroomTheme';
import { classroomFontClass } from '@/components/fc-batch01/theme/fonts';

export default function StudentClassActivityPage() {
  return (
    <ClassGuard roles={['student']}>
      <ClassroomFrame>
        <ClassroomScope fontClass={classroomFontClass} className="bg-transparent!">
          <Suspense>
            <StudentClassActivity />
          </Suspense>
        </ClassroomScope>
      </ClassroomFrame>
    </ClassGuard>
  );
}
