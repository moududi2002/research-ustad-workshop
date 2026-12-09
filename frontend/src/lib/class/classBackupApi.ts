// frontend/src/lib/class/classBackupApi.ts
//
// Backups of the LMS data (Super Admin only).

import { classApi } from './classApi';

export interface BackupRow {
  id: string;
  kind: 'manual' | 'auto';
  createdAt: string;
  createdByName: string;
  size: number;
  docs: number;
  counts: Record<string, number>;
}

export interface BackupStatus {
  configured: boolean;
  auto: { enabled: boolean; everyHours: number; keep: number };
  includes: string[];
  rows: BackupRow[];
  lastAutoError: { at: string; message: string } | null;
}

export interface BackupVerify {
  ok: boolean;
  reason?: string;
  docs?: number;
  collections?: number;
}

export async function getBackups() {
  const { data } = await classApi.get<BackupStatus>('/backups');

  return data;
}

export async function createBackup() {
  const { data } = await classApi.post<BackupRow>('/backups');

  return data;
}

export async function verifyBackup(id: string) {
  const { data } = await classApi.post<BackupVerify>(`/backups/${id}/verify`);

  return data;
}

export async function deleteBackup(id: string) {
  await classApi.delete(`/backups/${id}`);
}

export async function fetchBackupFile(id: string): Promise<Blob> {
  const { data } = await classApi.get<Blob>(`/backups/${id}/download`, { responseType: 'blob' });

  return new Blob([data], { type: 'application/octet-stream' });
}

export const backupFileName = (id: string) => `research-ustad-lms-${id}.rubak`;