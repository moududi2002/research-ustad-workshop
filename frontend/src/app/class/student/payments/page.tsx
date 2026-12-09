// frontend/src/app/class/student/payments/page.tsx

import ClassGuard from '@/components/class/shared/ClassGuard';
import StudentPayments from '@/components/class/student/StudentPayments';

export default function StudentPaymentsPage() {
  return (
    <ClassGuard roles={['student']}>
      <StudentPayments />
    </ClassGuard>
  );
}