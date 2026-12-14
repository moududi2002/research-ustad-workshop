// frontend/src/lib/class/classCertificateApi.ts
//
// Certificates. The PDF is never stored: it is drawn by the server every
// time it is opened or downloaded, and arrives here as a file in memory.

import { classApi } from './classApi';
import type { AvatarInfo } from './classProfileApi';

export type DeliveryStatus = 'queued' | 'sending' | 'sent' | 'failed' | 'skipped';

/* ---------------------------------------------------------------- student */

export interface MyCertificate {
  id: string;
  certificateId: string;
  fullName: string;
  title: string;
  courseTitle: string;
  batchName: string;
  completionDate: string;
  issuedAt: string;
  verifyUrl: string;
}

export async function getMyCertificates() {
  const { data } = await classApi.get<{ rows: MyCertificate[] }>('/learn/certificates');
  return data.rows;
}

/* ------------------------------------------------------------------ admin */

export interface CertificateBatchOption {
  id: string;
  code: string;
  name: string;
  courseTitle: string;
}

export async function listCertificateBatches() {
  const { data } = await classApi.get<{ rows: CertificateBatchOption[] }>('/certificates/batches');
  return data.rows;
}

export interface CertificateStudentRow {
  userId: string;
  fullName: string;
  studentId: string | null;
  email: string;
  avatar: AvatarInfo;
  attendance: { attended: number; total: number; percent: number | null };
  // null = nothing graded in the batch yet.
  resultPercent: number | null;
  certificate: {
    id: string;
    certificateId: string;
    status: 'issued' | 'revoked';
    emailStatus: DeliveryStatus;
    smsStatus: DeliveryStatus;
  } | null;
}

export interface CertificateStudents {
  batch: { id: string; code: string; name: string };
  defaultCompletionDate: string;
  rows: CertificateStudentRow[];
}

export async function getCertificateStudents(batchId: string) {
  const { data } = await classApi.get<CertificateStudents>(`/certificates/batches/${batchId}/students`);
  return data;
}

export interface CertificateRecord extends MyCertificate {
  userId: string;
  avatar: AvatarInfo;
  studentId: string | null;
  email: string;
  phone: string | null;
  status: 'issued' | 'revoked';
  revokedAt: string | null;
  revokeReason: string;
  emailStatus: DeliveryStatus;
  emailError: string;
  emailAttempts: number;
  smsStatus: DeliveryStatus;
  smsError: string;
  smsAttempts: number;
  issuedByName: string;
}

export async function getCertificateRecords(batchId: string) {
  const { data } = await classApi.get<{ rows: CertificateRecord[] }>(`/certificates/batches/${batchId}`);
  return data;
}

export interface IssueResult {
  requested: number;
  created: number;
  alreadyIssued: number;
  notEligible: string[];
  message: string;
}

export async function issueCertificates(batchId: string, userIds: string[], completionDate?: string) {
  const { data } = await classApi.post<IssueResult>(`/certificates/batches/${batchId}/issue`, {
    userIds,
    ...(completionDate ? { completionDate } : {}),
  });
  return data;
}

export async function retryCertificate(id: string) {
  await classApi.post(`/certificates/${id}/retry`);
}

export async function revokeCertificate(id: string, reason: string) {
  await classApi.patch(`/certificates/${id}/revoke`, { reason });
}

export async function restoreCertificate(id: string) {
  await classApi.patch(`/certificates/${id}/restore`);
}

/* -------------------------------------------------------------------- pdf */

// Where a PDF comes from: a student's own certificate, or any certificate
// of a batch for an admin.
export type PdfSource = { kind: 'mine'; certificateId: string } | { kind: 'admin'; id: string; certificateId: string };

export function pdfPath(source: PdfSource) {
  return source.kind === 'mine'
    ? `/learn/certificates/${encodeURIComponent(source.certificateId)}/pdf`
    : `/certificates/${source.id}/pdf`;
}

// Readable message for a failed PDF request (the error body is a Blob).
export function pdfErrorText(error: unknown): string {
  const status = (error as { response?: { status?: number } })?.response?.status;

  if (status === 429) return 'Too many requests. Please wait a minute and try again.';
  if (status === 404) return 'This certificate is not available.';
  if (status === 401 || status === 403) return 'Please log in again.';

  return 'Unable to prepare the certificate. Please try again.';
}

export async function fetchCertificatePdf(source: PdfSource): Promise<Blob> {
  const { data } = await classApi.get<Blob>(pdfPath(source), { responseType: 'blob' });

  return new Blob([data], { type: 'application/pdf' });
}

// Saves a file that is already in memory.
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// "1 December 2026" for a YYYY-MM-DD date.
export function formatCertDate(value: string): string {
  const date = new Date(`${value}T12:00:00Z`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}