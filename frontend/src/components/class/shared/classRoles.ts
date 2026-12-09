// frontend/src/components/class/shared/classRoles.ts

import type { ClassRole } from '@/lib/class/classApi';

export const ROLE_LABEL: Record<ClassRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  teacher: 'Teacher',
  student: 'Student',
};

// Where each role lands after login.
export function dashboardPath(role: ClassRole): string {
  switch (role) {
    case 'super_admin':
      return '/class/super-admin';
    case 'admin':
      return '/class/admin';
    case 'teacher':
      return '/class/teacher';
    default:
      return '/class/student';
  }
}