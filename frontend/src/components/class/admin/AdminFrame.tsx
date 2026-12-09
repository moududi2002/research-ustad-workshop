// frontend/src/components/class/admin/AdminFrame.tsx
//
// Shell for every Admin / Super Admin page: the menu depends on the
// permissions of the logged-in user.

'use client';

import { useClassUser } from '../shared/ClassGuard';
import ClassShell from '../shared/ClassShell';
import { navFor } from './adminNav';

export default function AdminFrame({ children }: { children: React.ReactNode }) {
  const user = useClassUser();

  return <ClassShell nav={navFor(user.role, user.permissions)}>{children}</ClassShell>;
}