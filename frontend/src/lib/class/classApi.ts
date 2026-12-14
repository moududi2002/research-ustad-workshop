// frontend/src/lib/class/classApi.ts
//
// API client for the class (LMS) area. Uses its own HttpOnly cookie
// (class_token), separate from the existing admin session.

import axios from 'axios';

import type { AvatarInfo } from './classProfileApi';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const classApi = axios.create({
  baseURL: `${API_URL}/api/class`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

export type ClassRole = 'super_admin' | 'admin' | 'teacher' | 'student';

export interface ClassUser {
  id: string;
  role: ClassRole;
  fullName: string;
  email: string;
  studentId?: string;
  permissions: string[];
  mustChangePassword: boolean;
}

export interface StudentProfile {
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  university: string;
  department: string;
  academicStatus: string;
  course: string;
  batch: string;
  // Everything registered under this email.
  programs?: { key: string; title: string; shortTitle: string }[];
}

// Readable message from a failed request.
export function apiError(error: unknown, fallback: string): string {
  const message = (
    error as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data?.message;

  return Array.isArray(message) ? message.join(', ') : message || fallback;
}

/* ------------------------------------------------------------------ auth */

export async function classLogin(identifier: string, password: string) {
  const { data } = await classApi.post<{ success: boolean; user: ClassUser }>(
    '/auth/login',
    { identifier, password },
  );

  return data.user;
}

export async function classLogout() {
  await classApi.post('/auth/logout');
}

export async function classMe() {
  const { data } = await classApi.get<{ user: ClassUser }>('/auth/me');

  return data.user;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
) {
  const { data } = await classApi.post<{ success: boolean; user: ClassUser }>(
    '/auth/change-password',
    { currentPassword, newPassword, confirmPassword },
  );

  return data.user;
}

export async function forgotPasswordRequest(identifier: string) {
  const { data } = await classApi.post<{ success: boolean; message: string }>(
    '/auth/forgot-password/request',
    { identifier },
  );

  return data;
}

export async function forgotPasswordReset(
  identifier: string,
  code: string,
  newPassword: string,
  confirmPassword: string,
) {
  const { data } = await classApi.post<{ success: boolean; message: string }>(
    '/auth/forgot-password/reset',
    { identifier, code, newPassword, confirmPassword },
  );

  return data;
}

/* ---------------------------------------------------- student registration */

export async function studentLookup(studentId: string) {
  const { data } = await classApi.post<{
    studentId: string;
    maskedEmail: string;
  }>('/student/lookup', { studentId });

  return data;
}

export async function studentSendOtp(studentId: string) {
  const { data } = await classApi.post<{
    success: boolean;
    maskedEmail: string;
    expiresInSeconds: number;
  }>('/student/send-otp', { studentId });

  return data;
}

export async function studentVerifyOtp(studentId: string, code: string) {
  const { data } = await classApi.post<{
    verificationToken: string;
    profile: StudentProfile;
  }>('/student/verify-otp', { studentId, code });

  return data;
}

export async function studentRegister(
  verificationToken: string,
  password: string,
  confirmPassword: string,
) {
  const { data } = await classApi.post<{ success: boolean; message: string }>(
    '/student/register',
    { verificationToken, password, confirmPassword },
  );

  return data;
}

/* ------------------------------------------------ Super Admin: users, logs */

export interface ClassUserRecord {
  id: string;
  role: ClassRole;
  fullName: string;
  email: string;
  phone: string | null;
  // Public profile page (clickable teacher name for students).
  profileUrl: string | null;
  avatar: AvatarInfo;
  teamMemberId: string | null;
  studentId: string | null;
  status: 'active' | 'disabled';
  permissions: string[];
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface ClassUsersPage {
  page: number;
  pageSize: number;
  total: number;
  counts: Record<ClassRole, number>;
  rows: ClassUserRecord[];
}

export interface PermissionCatalog {
  catalog: { key: string; label: string; group: string }[];
  defaults: Record<ClassRole, string[]>;
}

export interface TemporaryCredentials {
  temporaryPassword: string;
  emailSent: boolean;
}

export interface AuditLogRow {
  id: string;
  action: string;
  // Who did it (older servers do not send these two).
  actorId?: string | null;
  actorAvatar?: AvatarInfo;
  actorName: string | null;
  actorRole: string | null;
  targetType: string | null;
  targetLabel: string | null;
  meta: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
}

export interface AuditLogPage {
  page: number;
  pageSize: number;
  total: number;
  rows: AuditLogRow[];
}

export async function listClassUsers(params: {
  role?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const { data } = await classApi.get<ClassUsersPage>('/admin/users', { params });

  return data;
}

export async function createClassUser(body: {
  fullName: string;
  email: string;
  phone?: string;
  role: 'admin' | 'teacher';
  permissions?: string[];
  profileUrl?: string;
}) {
  const { data } = await classApi.post<
    TemporaryCredentials & { user: ClassUserRecord }
  >('/admin/users', body);

  return data;
}

/* ---- members of the Research Ustad team page (researchustad.org/team-members) */

export interface TeamMemberOption {
  id: string;
  fullName: string;
  email: string;
  designation: string;
  image: string | null;
  phone: string | null;
  profileUrl: string;
  // Already has an LMS account (so it cannot be added again).
  existingRole: ClassRole | null;
}

export async function listTeamMembers(search = '', refresh = false) {
  const { data } = await classApi.get<{
    rows: TeamMemberOption[];
    total: number;
    stale: boolean;
  }>('/admin/team-members', {
    params: { ...(search ? { search } : {}), ...(refresh ? { refresh: '1' } : {}) },
  });

  return data;
}

export async function createClassUserFromTeamMember(body: {
  memberId: string;
  role: 'admin' | 'teacher';
  permissions?: string[];
  profileUrl?: string;
}) {
  const { data } = await classApi.post<
    TemporaryCredentials & { user: ClassUserRecord }
  >('/admin/users/from-team-member', body);

  return data;
}

export async function updateClassUser(
  id: string,
  body: {
    fullName?: string;
    phone?: string;
    role?: 'admin' | 'teacher';
    permissions?: string[];
    status?: 'active' | 'disabled';
    // Empty text removes the link.
    profileUrl?: string;
  },
) {
  const { data } = await classApi.patch<{ user: ClassUserRecord }>(
    `/admin/users/${id}`,
    body,
  );

  return data.user;
}

export async function resetClassUserPassword(id: string) {
  const { data } = await classApi.post<TemporaryCredentials>(
    `/admin/users/${id}/reset-password`,
  );

  return data;
}

export async function getPermissionCatalog() {
  const { data } = await classApi.get<PermissionCatalog>('/admin/permissions');

  return data;
}

export async function listAuditLogs(params: {
  group?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const { data } = await classApi.get<AuditLogPage>('/admin/audit-logs', {
    params,
  });

  return data;
}