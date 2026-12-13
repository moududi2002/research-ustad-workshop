// frontend/src/components/class/shared/ClassGuard.tsx

'use client';

import { herePath, withNext } from '@/lib/class/loginNext';
import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FiRefreshCw } from 'react-icons/fi';

import { classMe, type ClassRole, type ClassUser } from '@/lib/class/classApi';
import { dashboardPath } from './classRoles';

const ClassUserContext = createContext<ClassUser | null>(null);

// Use inside any page protected by <ClassGuard>.
export function useClassUser(): ClassUser {
  const user = useContext(ClassUserContext);

  if (!user) {
    throw new Error('useClassUser must be used inside <ClassGuard>');
  }

  return user;
}

/**
 * Verifies the session (GET /api/class/auth/me) and the role.
 * Not logged in          -> /login
 * Wrong role             -> that user's own dashboard
 * Temporary password     -> /class/change-password
 */
export default function ClassGuard({
  roles,
  allowPasswordChange = false,
  children,
}: {
  roles: ClassRole[];
  // Only the change-password page sets this.
  allowPasswordChange?: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<ClassUser | null>(null);

  useEffect(() => {
    let active = true;

    classMe()
      .then((me) => {
        if (!active) return;

        if (me.mustChangePassword && !allowPasswordChange) {
          router.replace(withNext('/class/change-password', herePath()));
          return;
        }

        if (!roles.includes(me.role)) {
          router.replace(dashboardPath(me.role));
          return;
        }

        setUser(me);
      })
      .catch(() => {
        if (active) router.replace(withNext('/login', herePath()));
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F8FB]">
        <div className="flex items-center gap-3 font-semibold text-[#3A5A78]">
          <FiRefreshCw aria-hidden="true" className="animate-spin" />
          Verifying your session...
        </div>
      </div>
    );
  }

  return (
    <ClassUserContext.Provider value={user}>
      {children}
    </ClassUserContext.Provider>
  );
}