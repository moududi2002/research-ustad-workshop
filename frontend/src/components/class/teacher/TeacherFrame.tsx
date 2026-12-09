// frontend/src/components/class/teacher/TeacherFrame.tsx
//
// Shell for the Teacher pages: the menu depends on the teacher's permissions.

'use client';

import { useClassUser } from '../shared/ClassGuard';
import ClassShell from '../shared/ClassShell';
import { teacherNav } from './teacherNav';

export default function TeacherFrame({ children }: { children: React.ReactNode }) {
  const user = useClassUser();

  return <ClassShell nav={teacherNav(user.permissions)}>{children}</ClassShell>;
}