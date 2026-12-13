// backend/src/class/config/class.permissions.ts
//
// One list of permissions for the whole LMS. Later steps protect their
// endpoints with @ClassPermissions('courses.manage') and so on.
// Super Admin always has every permission and the two special ones
// (user management, audit log), which are never handed out.

import { ClassRole } from './class.constants';

export const CLASS_PERMISSION_CATALOG = [
  { key: 'courses.manage', label: 'Courses, batches, modules & classes', group: 'Academic' },
  { key: 'students.manage', label: 'Students & enrollment', group: 'Academic' },
  { key: 'routines.manage', label: 'Routine & class links', group: 'Academic' },
  { key: 'resources.manage', label: 'Resources & recordings', group: 'Content' },
  { key: 'exams.manage', label: 'Exams', group: 'Assessment' },
  { key: 'assignments.manage', label: 'Assignments', group: 'Assessment' },
  { key: 'evaluation.manage', label: 'Evaluation & grading', group: 'Assessment' },
  { key: 'attendance.manage', label: 'Attendance', group: 'Operations' },
  { key: 'announcements.manage', label: 'Announcements & notices', group: 'Operations' },
  { key: 'certificates.manage', label: 'Certificates', group: 'Operations' },
  { key: 'payments.manage', label: 'Payments & enrollment', group: 'Operations' },
  { key: 'reports.view', label: 'Reports & analytics', group: 'Operations' },
  // Investment & Earning. Not given to Admins by default: Super Admin
  // turns them on for the Admins who should see the money.
  { key: 'finance.view', label: 'Investment & Earning — view and reports', group: 'Finance' },
  { key: 'finance.manage', label: 'Investment & Earning — add, edit and delete', group: 'Finance' },
  // Mail & SMS to students. Also not given to Admins by default.
  { key: 'outreach.manage', label: 'Mail & SMS — email and SMS to students', group: 'Communication' },
] as const;

export type ClassPermission =
  (typeof CLASS_PERMISSION_CATALOG)[number]['key'];

export const ALL_PERMISSIONS: ClassPermission[] =
  CLASS_PERMISSION_CATALOG.map((item) => item.key);

export const ROLE_DEFAULT_PERMISSIONS: Record<ClassRole, ClassPermission[]> = {
  super_admin: [...ALL_PERMISSIONS],
  admin: ALL_PERMISSIONS.filter((key) => !key.startsWith('finance.') && !key.startsWith('outreach.')),
  teacher: [
    'resources.manage',
    'exams.manage',
    'assignments.manage',
    'evaluation.manage',
    'attendance.manage',
  ],
  student: [],
};

// Keeps only known permission keys, without duplicates.
export function sanitizePermissions(input: unknown): ClassPermission[] {
  if (!Array.isArray(input)) return [];

  return Array.from(
    new Set(
      input.filter((item): item is ClassPermission =>
        ALL_PERMISSIONS.includes(item as ClassPermission),
      ),
    ),
  );
}

// What a user may actually do right now.
export function effectivePermissions(user: {
  role: ClassRole;
  permissions?: string[];
}): ClassPermission[] {
  if (user.role === 'super_admin') return [...ALL_PERMISSIONS];
  if (user.role === 'student') return [];

  return user.permissions
    ? sanitizePermissions(user.permissions)
    : [...ROLE_DEFAULT_PERMISSIONS[user.role]];
}