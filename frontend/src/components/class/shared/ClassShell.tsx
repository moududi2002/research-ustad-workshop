// frontend/src/components/class/shared/ClassShell.tsx
//
// Common dashboard frame for every role.
//   - Desktop (wide screens): a fixed side panel with the menu.
//   - Phone / tablet: a top bar with a "≡" button. It opens the same menu as a
//     side panel; choosing a page opens it and closes the panel.
// The picture at the top right (and the card in the panel) opens "My profile".

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import type { IconType } from 'react-icons';
import {
  FiActivity,
  FiAward,
  FiBarChart2,
  FiBell,
  FiBookOpen,
  FiCalendar,
  FiCheckSquare,
  FiClipboard,
  FiCreditCard,
  FiDatabase,
  FiEdit3,
  FiFolder,
  FiHome,
  FiLayers,
  FiLogOut,
  FiMenu,
  FiMessageCircle,
  FiMessageSquare,
  FiMonitor,
  FiPieChart,
  FiTrendingUp,
  FiUser,
  FiUserCheck,
  FiUsers,
  FiX,
  FiSliders,
  FiTrendingDown,
  FiSend,
  FiVideo,
} from 'react-icons/fi';

import { classLogout } from '@/lib/class/classApi';
import { connectClassSocket, disconnectClassSocket, onSocket } from '@/lib/class/classSocket';
import { useChatUnread } from '@/lib/class/useChatUnread';
import Avatar from './Avatar';
import { useClassUser } from './ClassGuard';
import { MyProfileContext, useLoadMyPicture } from './MyProfileContext';
import NotificationBell from './NotificationBell';
import { ROLE_LABEL } from './classRoles';

export interface ClassNavItem {
  label: string;
  href: string;
}

// Where the "My devices" / "My profile" pages of each role live.
const ACCOUNT_BASE = {
  student: '/class/student',
  teacher: '/class/teacher',
  admin: '/class/admin',
  super_admin: '/class/admin',
} as const;

const ICONS: Record<string, IconType> = {
  Dashboard: FiHome,
  'My Courses': FiBookOpen,
  'My Classes': FiBookOpen,
  Classroom: FiMonitor,
  'Class Activity': FiUsers,
  'Live Classes': FiVideo,
  'Classroom Management': FiSliders,
  Investment: FiTrendingDown,
  Earning: FiTrendingUp,
  'Finance Report': FiPieChart,
  Courses: FiBookOpen,
  Programs: FiLayers,
  Enrollments: FiUserCheck,
  'Profile requests': FiUserCheck,
  Performance: FiTrendingUp,
  Routine: FiCalendar,
  Resources: FiFolder,
  Exams: FiEdit3,
  Assignments: FiClipboard,
  Results: FiBarChart2,
  Attendance: FiCheckSquare,
  Notices: FiBell,
  Forum: FiMessageCircle,
  Messages: FiMessageSquare,
  'Mail & SMS': FiSend,
  Certificates: FiAward,
  Payments: FiCreditCard,
  Reports: FiPieChart,
  Users: FiUsers,
  'Activity Log': FiActivity,
  Backup: FiDatabase,
};

// Staff menus are long, so they are grouped under small headings.
const GROUPS: Record<string, string> = {
  Dashboard: 'Main',
  'My Classes': 'Main',
  Classroom: 'Main',
  'Class Activity': 'Main',
  'Live Classes': 'Main',
  'Classroom Management': 'Academics',
  Investment: 'Investment & Earning',
  Earning: 'Investment & Earning',
  'Finance Report': 'Investment & Earning',
  Courses: 'Academics',
  Programs: 'Academics',
  Enrollments: 'Academics',
  'Profile requests': 'Academics',
  Routine: 'Academics',
  Resources: 'Academics',
  Exams: 'Academics',
  Assignments: 'Academics',
  Results: 'Academics',
  Attendance: 'Academics',
  Notices: 'Communication',
  Forum: 'Communication',
  Messages: 'Communication',
  'Mail & SMS': 'Communication',
  Certificates: 'Records',
  Payments: 'Records',
  Reports: 'Records',
  Users: 'System',
  'Activity Log': 'System',
  Backup: 'System',
};

// A dashboard link is active only on its own page; others also on their sub pages.
const ROOTS = ['/class/student', '/class/teacher', '/class/admin', '/class/super-admin'];

function isActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;

  return !ROOTS.includes(href) && pathname.startsWith(`${href}/`);
}

function Menu({
  nav,
  grouped,
  pathname,
  unread,
  onNavigate,
}: {
  nav: ClassNavItem[];
  grouped: boolean;
  pathname: string;
  unread: number;
  onNavigate?: () => void;
}) {
  const sections: { title: string; items: ClassNavItem[] }[] = [];

  for (const item of nav) {
    const title = grouped ? (GROUPS[item.label] ?? 'More') : '';
    const section = sections.find((s) => s.title === title);

    if (section) section.items.push(item);
    else sections.push({ title, items: [item] });
  }

  return (
    <nav aria-label="Main menu" className="space-y-5">
      {sections.map((section) => (
        <div key={section.title || 'all'}>
          {section.title && (
            <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
              {section.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = ICONS[item.label] ?? FiLayers;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      active
                        ? 'bg-[#263D55] text-white shadow-soft'
                        : 'text-slate-600 hover:bg-[#F5F8FB] hover:text-[#263D55]'
                    }`}
                  >
                    <Icon aria-hidden="true" className={`shrink-0 text-base ${active ? 'text-[#F0C9BE]' : 'text-slate-400'}`} />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.href.endsWith('/messages') && unread > 0 && (
                      <span
                        data-testid="messages-badge"
                        aria-label={`${unread} unread`}
                        className="inline-grid min-w-5 place-items-center rounded-full bg-[#D79A89] px-1.5 text-[11px] font-bold leading-5 text-[#263D55]"
                      >
                        {unread > 99 ? '99+' : unread}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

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
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  // A temporary-password session may not use messages / profile yet.
  const normal = !user.mustChangePassword;
  const unread = useChatUnread(normal);
  const picture = useLoadMyPicture(normal);

  const base = ACCOUNT_BASE[user.role];
  const profileHref = `${base}/profile`;
  const devicesHref = `${base}/devices`;
  const grouped = user.role !== 'student';

  // Going to another page closes the panel.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // While the panel is open: Escape closes it, the page behind does not scroll.
  useEffect(() => {
    if (!open) return undefined;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const previous = document.body.style.overflow;

    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
      menuButton.current?.focus({ preventScroll: true });
    };
  }, [open]);

  // The live connection starts with a normal session and stays for the whole visit.
  useEffect(() => {
    if (normal) connectClassSocket();
  }, [normal]);

  // A message arrives while the person is somewhere else: a small notice that opens it.
  const messagesHref = `${base}/messages`;

  useEffect(() => {
    if (!normal) return undefined;

    return onSocket(
      'message:new',
      (p: { threadId: string; message: { mine: boolean; body: string; image: unknown }; from: { fullName: string } }) => {
        if (p.message.mine) return;

        const viewing =
          window.location.pathname === messagesHref &&
          new URLSearchParams(window.location.search).get('thread') === p.threadId &&
          !document.hidden;

        if (viewing) return;

        const text = p.message.body || (p.message.image ? '📷 Photo' : '');

        toast.custom(
          (t) => (
            <button
              type="button"
              data-testid="message-toast"
              onClick={() => {
                toast.dismiss(t.id);
                router.push(`${messagesHref}?thread=${p.threadId}`);
              }}
              className={`flex max-w-sm items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-card transition ${t.visible ? 'opacity-100' : 'opacity-0'}`}
            >
              <FiMessageSquare aria-hidden="true" className="mt-0.5 shrink-0 text-[#D79A89]" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-slate-900">{p.from.fullName}</span>
                <span className="block truncate text-xs text-slate-500">{text.slice(0, 80)}</span>
              </span>
            </button>
          ),
          { id: `msg-${p.threadId}`, duration: 5000 },
        );
      },
    );
  }, [normal, messagesHref, router]);

  async function logout() {
    try {
      await classLogout();
    } finally {
      disconnectClassSocket();
      router.replace('/login');
    }
  }

  const logo = (
    <Link href="/" className="flex items-center gap-3">
      <Image
        src="/images/RU_logo.png"
        alt="Research Ustad"
        width={44}
        height={44}
        className="h-10 w-10"
      />
      <span>
        <span className="block font-bold leading-tight text-[#263D55]">Research Ustad</span>
        <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#3A5A78]">
          Learning Platform
        </span>
      </span>
    </Link>
  );

  // The person card, the menu and the account links: the same in both panels.
  const panelBody = (onNavigate?: () => void) => (
    <>
      {normal && (
        <Link
          href={profileHref}
          onClick={onNavigate}
          data-testid="profile-card"
          className="mx-4 mb-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-[#F5F8FB] p-3 transition hover:border-[#D79A89]"
        >
          <Avatar userId={user.id} name={user.fullName} avatar={picture.avatar} size={44} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-slate-900">{user.fullName}</span>
            <span className="block truncate text-xs text-slate-500">
              {picture.nickname ? `“${picture.nickname}” · ` : ''}
              {ROLE_LABEL[user.role]}
            </span>
          </span>
        </Link>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <Menu nav={nav} grouped={grouped} pathname={pathname} unread={unread} onNavigate={onNavigate} />
      </div>

      <div className="space-y-0.5 border-t border-slate-100 p-4">
        {normal && (
          <>
            <Link
              href={profileHref}
              onClick={onNavigate}
              aria-current={isActive(pathname, profileHref) ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive(pathname, profileHref) ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-[#F5F8FB]'
              }`}
            >
              <FiUser aria-hidden="true" className="text-base" /> My profile
            </Link>
            <Link
              href={devicesHref}
              onClick={onNavigate}
              aria-current={isActive(pathname, devicesHref) ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive(pathname, devicesHref) ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-[#F5F8FB]'
              }`}
            >
              <FiMonitor aria-hidden="true" className="text-base" /> My devices
            </Link>
          </>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-[#F0C9BE]/40 hover:text-[#263D55]"
        >
          <FiLogOut aria-hidden="true" className="text-base" /> Logout
        </button>
      </div>
    </>
  );

  return (
    <MyProfileContext.Provider value={picture}>
      <div className="min-h-screen bg-[#F5F8FB] text-slate-900">
        {/* Desktop side panel */}
        <aside
          data-testid="sidebar"
          aria-label="Side panel"
          className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex"
        >
          <div className="flex h-20 shrink-0 items-center px-5">{logo}</div>
          {panelBody()}
        </aside>

        {/* Phone / tablet side panel */}
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close the menu"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-[#263D55]/50 backdrop-blur-[1px]"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              data-testid="mobile-drawer"
              className="absolute inset-y-0 left-0 flex w-76 max-w-[85vw] flex-col bg-white shadow-xl"
            >
              <div className="flex h-16 shrink-0 items-center justify-between pl-5 pr-3">
                {logo}
                <button
                  ref={closeButton}
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close the menu"
                  className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <FiX aria-hidden="true" />
                </button>
              </div>
              <div className="flex min-h-0 flex-1 flex-col pt-2">{panelBody(() => setOpen(false))}</div>
            </div>
          </div>
        )}

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
            <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  ref={menuButton}
                  type="button"
                  data-testid="mobile-menu-button"
                  onClick={() => setOpen(true)}
                  aria-label="Open the menu"
                  aria-expanded={open}
                  className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-xl text-[#263D55] hover:bg-slate-50 lg:hidden"
                >
                  <FiMenu aria-hidden="true" />
                </button>
                <Link href="/" className="flex items-center gap-2 lg:hidden">
                  <Image src="/images/RU_logo.png" alt="Research Ustad" width={32} height={32} className="h-8 w-8" />
                  <span className="hidden font-bold text-[#263D55] min-[420px]:inline">Research Ustad</span>
                </Link>
                <p className="hidden text-sm font-semibold text-slate-500 lg:block">
                  {ROLE_LABEL[user.role]} area
                </p>
              </div>

              <div className="flex items-center gap-3">
                {/* The bell needs a normal session (not a temporary password). */}
                {normal && <NotificationBell />}

                {normal ? (
                  <Link
                    href={profileHref}
                    data-testid="profile-link"
                    title="My profile"
                    aria-label="My profile"
                    className="flex items-center gap-3 rounded-full py-1 pl-1 pr-1 transition hover:bg-slate-50 sm:pr-3"
                  >
                    <Avatar userId={user.id} name={user.fullName} avatar={picture.avatar} size={38} />
                    <span className="hidden text-left sm:block">
                      <span className="block max-w-44 truncate text-sm font-bold leading-tight">{user.fullName}</span>
                      <span className="block text-xs text-slate-500">{ROLE_LABEL[user.role]}</span>
                    </span>
                  </Link>
                ) : (
                  <span className="hidden text-right sm:block">
                    <span className="block text-sm font-bold leading-tight">{user.fullName}</span>
                    <span className="block text-xs text-slate-500">{ROLE_LABEL[user.role]}</span>
                  </span>
                )}
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
        </div>
      </div>
    </MyProfileContext.Provider>
  );
}