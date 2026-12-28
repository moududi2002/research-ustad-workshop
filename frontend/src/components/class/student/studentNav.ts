// frontend/src/components/class/student/studentNav.ts

import type { ClassNavItem } from '../shared/ClassShell';

export const STUDENT_NAV: ClassNavItem[] = [
  { label: 'My Courses', href: '/class/student' },
  { label: 'Classroom', href: '/class/classroom' },
  { label: 'Class Activity', href: '/class/student/class-activity' },
  { label: 'Performance', href: '/class/student/performance' },
  { label: 'Routine', href: '/class/student/routine' },
  { label: 'Notices', href: '/class/student/notices' },
  { label: 'Forum', href: '/class/student/forum' },
  { label: 'Messages', href: '/class/student/messages' },
  { label: 'Certificates', href: '/class/student/certificates' },
  { label: 'Payments', href: '/class/student/payments' },
];