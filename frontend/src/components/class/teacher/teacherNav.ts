// frontend/src/components/class/teacher/teacherNav.ts

import type { ClassNavItem } from '../shared/ClassShell';

export function teacherNav(permissions: string[]): ClassNavItem[] {
  const items: ClassNavItem[] = [
    { label: 'My Classes', href: '/class/teacher' },
    // Slides of the classes this teacher takes.
    { label: 'Classroom', href: '/class/classroom' },
    // Group activities of these classes (answers and progress).
    { label: 'Class Activity', href: '/class/teacher/class-activity' },
  ];

  if (permissions.includes('resources.manage')) {
    items.push({ label: 'Resources', href: '/class/teacher/resources' });
  }

  if (permissions.includes('exams.manage')) {
    items.push({ label: 'Exams', href: '/class/teacher/exams' });
  }

  if (permissions.includes('assignments.manage') || permissions.includes('evaluation.manage')) {
    items.push({ label: 'Assignments', href: '/class/teacher/assignments' });
  }

  if (permissions.includes('evaluation.manage')) {
    items.push({ label: 'Results', href: '/class/teacher/results' });
  }

  if (permissions.includes('attendance.manage')) {
    items.push({ label: 'Attendance', href: '/class/teacher/attendance' });
  }

  if (permissions.includes('announcements.manage')) {
    items.push({ label: 'Notices', href: '/class/teacher/notices' });
  }

  // Every teacher can follow the forum of the batches they teach.
  items.push({ label: 'Forum', href: '/class/teacher/forum' });

  // Private messages with students and staff.
  items.push({ label: 'Messages', href: '/class/teacher/messages' });

  return items;
}