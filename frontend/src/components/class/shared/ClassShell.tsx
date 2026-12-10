// frontend/src/components/class/shared/ClassShell.tsx
//
// Common dashboard frame for every role: header, role badge, navigation, logout.
// Later steps pass real menu items through the `nav` prop.

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FiLogOut, FiMonitor } from 'react-icons/fi';

import { classLogout } from '@/lib/class/classApi';
import { useChatUnread } from '@/lib/class/useChatUnread';
import { useClassUser } from './ClassGuard';
import NotificationBell from './NotificationBell';
import { ROLE_LABEL } from './classRoles';

export interface ClassNavItem {
  label: string;
  href: string;
}

// Where the "My devices" page of each role lives.
const DEVICES_PATH = {
  student: '/class/student/devices',
  teacher: '/class/teacher/devices',
  admin: '/class/admin/devices',
  super_admin: '/class/admin/devices',
} as const;

export default function ClassShell({
  nav = [],
  children,
}: {
  nav?: ClassNavItem[];
  children: React.ReactNode;
}) {
  const user = useClassUser();
  const router = useRouter();
  const pathname = usePathname();
  // A temporary-password session may not use the messages yet.
  const unread = useChatUnread(!user.mustChangePassword);

  async function logout() {
    try {
      await classLogout();
    } finally {
      router.replace('/login');
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F8FB] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="container-custom flex h-16 items-center justify-between gap-4 sm:h-20">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/images/RU_logo.png"
              alt="Research Ustad"
              width={48}
              height={48}
              className="h-10 w-10 sm:h-12 sm:w-12"
            />
            <div>
              <p className="font-bold leading-tight">Research Ustad</p>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#3A5A78]">
                Learning Platform
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {/* The bell needs a normal session (not a temporary password). */}
            {!user.mustChangePassword && <NotificationBell />}

            {!user.mustChangePassword && (
              <Link
                href={DEVICES_PATH[user.role]}
                title="My devices"
                aria-label="My devices"
                className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50"
              >
                <FiMonitor aria-hidden="true" />
              </Link>
            )}

            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold leading-tight">{user.fullName}</p>
              <p className="text-xs text-slate-500">{ROLE_LABEL[user.role]}</p>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <FiLogOut aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {nav.length > 0 && (
          <nav className="border-t border-slate-100">
            <div className="container-custom flex gap-1 overflow-x-auto py-2">
              {nav.map((item) => {
                const active = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${
                      active
                        ? 'bg-[#263D55] text-white'
                        : 'text-slate-600 hover:bg-[#F5F8FB]'
                    }`}
                  >
                    {item.label}
                    {item.href.endsWith('/messages') && unread > 0 && (
                      <span data-testid="messages-badge" aria-label={`${unread} unread`} className="ml-2 inline-grid min-w-[1.25rem] place-items-center rounded-full bg-[#D79A89] px-1.5 text-[11px] font-bold leading-5 text-[#263D55]">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="container-custom py-8 sm:py-10">{children}</main>
    </div>
  );
}