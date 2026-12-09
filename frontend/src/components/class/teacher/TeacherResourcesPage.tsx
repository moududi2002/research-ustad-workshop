// frontend/src/components/class/teacher/TeacherResourcesPage.tsx

'use client';

import ResourcesManager from '../resources/ResourcesManager';
import { useClassUser } from '../shared/ClassGuard';
import ClassShell from '../shared/ClassShell';
import { teacherNav } from './teacherNav';

export default function TeacherResourcesPage() {
  const user = useClassUser();

  return (
    <ClassShell nav={teacherNav(user.permissions)}>
      <ResourcesManager />
    </ClassShell>
  );
}