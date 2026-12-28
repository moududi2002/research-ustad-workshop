// frontend/src/components/class/admin/adminNav.ts
//
// Menu of the Super Admin / Admin area. Later steps add their pages here.

import type { ClassRole } from '@/lib/class/classApi';
import type { ClassNavItem } from '../shared/ClassShell';

interface AdminNavItem extends ClassNavItem {
  // Admin needs this permission to see the item (Super Admin sees all).
  permission?: string;
  superAdminOnly?: boolean;
}

const ITEMS: AdminNavItem[] = [
  { label: 'Dashboard', href: '/class/super-admin' },
  { label: 'Dashboard', href: '/class/admin' },
  // Slides of the courses (every Admin / Super Admin).
  { label: 'Classroom', href: '/class/classroom' },
  // Start / join any class with its Zoom / Meet link (every Admin / Super Admin).
  { label: 'Live Classes', href: '/class/admin/live-classes' },
  // Group activities of a class, open for students for some days.
  { label: 'Class Activity', href: '/class/admin/class-activity' },
  { label: 'Classroom Management', href: '/class/admin/classroom' },
  { label: 'Courses', href: '/class/admin/courses', permission: 'courses.manage' },
  { label: 'Programs', href: '/class/admin/programs', permission: 'courses.manage' },
  { label: 'Enrollments', href: '/class/admin/enrollments', permission: 'students.manage' },
  // Students asking for a new email / one more name change.
  { label: 'Profile requests', href: '/class/admin/profile-requests', permission: 'students.manage' },
  { label: 'Routine', href: '/class/admin/routine', permission: 'routines.manage' },
  { label: 'Resources', href: '/class/admin/resources', permission: 'resources.manage' },
  { label: 'Exams', href: '/class/admin/exams', permission: 'exams.manage' },
  { label: 'Assignments', href: '/class/admin/assignments', permission: 'assignments.manage' },
  { label: 'Results', href: '/class/admin/results', permission: 'evaluation.manage' },
  { label: 'Attendance', href: '/class/admin/attendance', permission: 'attendance.manage' },
  { label: 'Notices', href: '/class/admin/notices', permission: 'announcements.manage' },
  { label: 'Forum', href: '/class/admin/forum' },
  { label: 'Messages', href: '/class/admin/messages' },
  // Email / SMS to students (Super Admin, and Admins given outreach.manage).
  { label: 'Mail & SMS', href: '/class/admin/outreach', permission: 'outreach.manage' },
  { label: 'Certificates', href: '/class/admin/certificates', permission: 'certificates.manage' },
  { label: 'Payments', href: '/class/admin/payments', permission: 'payments.manage' },
  // Course page settings, coupons and participants of every public batch.
  { label: 'Batch Management', href: '/class/admin/batch-management', permission: 'payments.manage' },
  { label: 'Reports', href: '/class/admin/reports', permission: 'reports.view' },
  // Investment & Earning (Super Admin, and Admins given finance.view).
  { label: 'Investment', href: '/class/admin/finance/investment', permission: 'finance.view' },
  { label: 'Earning', href: '/class/admin/finance/earning', permission: 'finance.view' },
  { label: 'Finance Report', href: '/class/admin/finance/report', permission: 'finance.view' },
  { label: 'Users', href: '/class/super-admin/users', superAdminOnly: true },
  { label: 'Activity Log', href: '/class/super-admin/activity', superAdminOnly: true },
  { label: 'Backup', href: '/class/super-admin/backup', superAdminOnly: true },
];

export function navFor(role: ClassRole, permissions: string[] = []): ClassNavItem[] {
  if (role !== 'super_admin' && role !== 'admin') return [];

  const isSuper = role === 'super_admin';

  return ITEMS.filter((item) => {
    // One dashboard link per role.
    if (item.label === 'Dashboard') {
      return isSuper ? item.href.includes('super-admin') : item.href === '/class/admin';
    }

    if (item.superAdminOnly) return isSuper;
    if (item.permission && !isSuper) return permissions.includes(item.permission);

    return true;
  }).map(({ label, href }) => ({ label, href }));
}