// backend/src/class/config/class.constants.ts

import { allowedOrigins } from '../../common/allowed-origins';

export const CLASS_COLLECTIONS = {
  users: 'class_users',
  otps: 'class_otps',
  passwordResets: 'class_password_resets',
  auditLogs: 'class_audit_logs',
  courses: 'class_courses',
  batches: 'class_batches',
  modules: 'class_modules',
  sessions: 'class_sessions',
  enrollments: 'class_enrollments',
  resources: 'class_resources',
  exams: 'class_exams',
  examAttempts: 'class_exam_attempts',
  assignments: 'class_assignments',
  submissions: 'class_submissions',
  // Answers a student is still writing (section by section), before Submit.
  assignmentDrafts: 'class_assignment_drafts',
  attendance: 'class_attendance',
  notices: 'class_notices',
  certificates: 'class_certificates',
  forumThreads: 'class_forum_threads',
  forumPosts: 'class_forum_posts',
  noticeDeliveries: 'class_notice_deliveries',
  notificationState: 'class_notification_state',
  students: 'class_students',
  counters: 'class_counters',
  files: 'class_files',
  loginSessions: 'class_login_sessions',
  chatThreads: 'class_chat_threads',
  chatMessages: 'class_chat_messages',
  avatars: 'class_avatars',
  chatImages: 'class_chat_images',
  // Investment & Earning (manual money records).
  financeEntries: 'class_finance_entries',
  // Mail & SMS to students.
  outreachCampaigns: 'class_outreach_campaigns',
  outreachDeliveries: 'class_outreach_deliveries',
  outreachTemplates: 'class_outreach_templates',
  // Students asking to change their account email.
  emailRequests: 'class_email_requests',
} as const;

export const CLASS_COOKIE = 'class_token';

export const CLASS_ROLES = [
  'super_admin',
  'admin',
  'teacher',
  'student',
] as const;

export type ClassRole = (typeof CLASS_ROLES)[number];

// Local development addresses count only outside production.
export const CLASS_ALLOWED_ORIGINS = allowedOrigins().filter(
  (origin) => origin !== 'http://localhost:3003',
);

export const CLASS_SESSION_SECONDS = 8 * 60 * 60;

// Class tokens use their own secret so an admin JWT can never be
// accepted here (and the other way round).
export function classJwtSecret(): string {
  if (process.env.CLASS_JWT_SECRET) {
    return process.env.CLASS_JWT_SECRET;
  }

  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing');
  }

  return `${process.env.JWT_SECRET}:class`;
}

export function classFrontendUrl(): string {
  return (
    process.env.COURSE_FRONTEND_PUBLIC_URL ||
    'https://workshop.researchustad.org'
  ).replace(/\/$/, '');
}