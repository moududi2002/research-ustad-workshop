// frontend/src/components/class/admin/AdminHome.tsx
//
// Landing page for Super Admin and Admin (more menus come in the next steps).

'use client';

import Link from 'next/link';
import { FiActivity, FiArrowRight, FiAward, FiBarChart2, FiBell, FiBookOpen, FiCalendar, FiCheckSquare, FiClipboard, FiCreditCard, FiDatabase, FiEdit3, FiFolder, FiHash, FiUserCheck, FiUsers } from 'react-icons/fi';
import type { IconType } from 'react-icons';

import { useClassUser } from '../shared/ClassGuard';
import { ROLE_LABEL } from '../shared/classRoles';
import AdminFrame from './AdminFrame';

interface Card {
  title: string;
  text: string;
  href: string;
  icon: IconType;
  permission?: string;
  superAdminOnly?: boolean;
}

const CARDS: Card[] = [
  {
    title: 'Courses & batches',
    text: 'Create courses and batches, build modules and classes, assign teachers.',
    href: '/class/admin/courses',
    icon: FiBookOpen,
    permission: 'courses.manage',
  },
  {
    title: 'Programs & Student IDs',
    text: 'See who registered for each workshop and course, issue Student IDs, and link a batch so its students join automatically.',
    href: '/class/admin/programs',
    icon: FiHash,
    permission: 'courses.manage',
  },
  {
    title: 'Enrollments',
    text: 'Add students to a batch, suspend or drop them, see who joined.',
    href: '/class/admin/enrollments',
    icon: FiUserCheck,
    permission: 'students.manage',
  },
  {
    title: 'Routine & class links',
    text: 'Set the time of every class and add its Zoom / Meet link.',
    href: '/class/admin/routine',
    icon: FiCalendar,
    permission: 'routines.manage',
  },
  {
    title: 'Resources',
    text: 'Add YouTube recordings, links and notes for each batch.',
    href: '/class/admin/resources',
    icon: FiFolder,
    permission: 'resources.manage',
  },
  {
    title: 'Exams',
    text: 'Create timed multiple choice exams. Marks are given automatically.',
    href: '/class/admin/exams',
    icon: FiEdit3,
    permission: 'exams.manage',
  },
  {
    title: 'Assignments',
    text: 'Give assignments, read the work students send and give marks.',
    href: '/class/admin/assignments',
    icon: FiClipboard,
    permission: 'assignments.manage',
  },
  {
    title: 'Results',
    text: 'Marks of every student in a batch, with a CSV download.',
    href: '/class/admin/results',
    icon: FiAward,
    permission: 'evaluation.manage',
  },
  {
    title: 'Attendance',
    text: 'Mark who came to each class and see the attendance report.',
    href: '/class/admin/attendance',
    icon: FiCheckSquare,
    permission: 'attendance.manage',
  },
  {
    title: 'Notices',
    text: 'Write notices for one batch or for every batch.',
    href: '/class/admin/notices',
    icon: FiBell,
    permission: 'announcements.manage',
  },
  {
    title: 'Certificates',
    text: 'Issue certificates to students. They get an email and SMS and download the PDF from their dashboard.',
    href: '/class/admin/certificates',
    icon: FiAward,
    permission: 'certificates.manage',
  },
  {
    title: 'Payments',
    text: 'Money received, payment list, receipts and CSV. Students who paid but have no LMS account yet.',
    href: '/class/admin/payments',
    icon: FiCreditCard,
    permission: 'payments.manage',
  },
  {
    title: 'Batch Management',
    text: 'Course page fees, dates, registration on/off, coupons and participants of every batch.',
    href: '/class/admin/batch-management',
    icon: FiCalendar,
    permission: 'payments.manage',
  },
  {
    title: 'Reports',
    text: 'Attendance, results, exams and certificates: an overview and a report for each batch.',
    href: '/class/admin/reports',
    icon: FiBarChart2,
    permission: 'reports.view',
  },
  {
    title: 'Users & permissions',
    text: 'Create Admin and Teacher accounts, set what each person can do, reset passwords.',
    href: '/class/super-admin/users',
    icon: FiUsers,
    superAdminOnly: true,
  },
  {
    title: 'Activity log',
    text: 'Who logged in, who changed what, and when.',
    href: '/class/super-admin/activity',
    icon: FiActivity,
    superAdminOnly: true,
  },
  {
    title: 'Backup',
    text: 'Make an encrypted copy of all LMS data, check it and download it. Automatic backups can be turned on.',
    href: '/class/super-admin/backup',
    icon: FiDatabase,
    superAdminOnly: true,
  },
];

export default function AdminHome() {
  const user = useClassUser();
  const isSuper = user.role === 'super_admin';

  const cards = CARDS.filter((card) => {
    if (card.superAdminOnly) return isSuper;
    if (card.permission && !isSuper) return user.permissions.includes(card.permission);
    return true;
  });

  return (
    <AdminFrame>
      <section className="rounded-2xl bg-[#263D55] p-7 text-white shadow-card sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
          {ROLE_LABEL[user.role]} Dashboard
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
          Welcome, {user.fullName}
        </h1>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition hover:border-[#3A5A78]/40"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
              <card.icon aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg font-bold text-[#263D55]">{card.title}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">{card.text}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
              Open <FiArrowRight className="transition group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </section>

      {cards.length === 0 && (
        <p className="mt-6 rounded-2xl border border-slate-200 bg-white p-7 text-sm text-slate-500 shadow-soft">
          Your account has no permissions yet. Please ask the Super Admin.
        </p>
      )}
    </AdminFrame>
  );
}