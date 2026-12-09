// frontend/src/app/class/student/certificates/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import ClassShell from '@/components/class/shared/ClassShell';
import StudentCertificates from '@/components/class/student/StudentCertificates';
import { STUDENT_NAV } from '@/components/class/student/studentNav';

export default function StudentCertificatesPage() {
  return (
    <ClassGuard roles={['student']}>
      <ClassShell nav={STUDENT_NAV}>
        <h1 className="mb-5 font-display text-2xl font-extrabold text-[#263D55]">My certificates</h1>
        <StudentCertificates showEmpty heading={false} />
      </ClassShell>
    </ClassGuard>
  );
}