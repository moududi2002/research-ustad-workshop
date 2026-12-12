// frontend/src/components/class/classroom/ClassroomFrame.tsx
//
// The usual LMS shell of the signed-in role (admin, teacher or student).

'use client';

import AdminFrame from '../admin/AdminFrame';
import { useClassUser } from '../shared/ClassGuard';
import ClassShell from '../shared/ClassShell';
import { STUDENT_NAV } from '../student/studentNav';
import TeacherFrame from '../teacher/TeacherFrame';

export default function ClassroomFrame({ children }: { children: React.ReactNode }) {
  const user = useClassUser();

  if (user.role === 'admin' || user.role === 'super_admin') return <AdminFrame>{children}</AdminFrame>;
  if (user.role === 'teacher') return <TeacherFrame>{children}</TeacherFrame>;
  return <ClassShell nav={STUDENT_NAV}>{children}</ClassShell>;
}
