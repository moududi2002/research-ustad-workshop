// backend/src/class/types/class-backup.types.ts

export type BackupKind = 'manual' | 'auto';

// Saved next to every backup file (no secrets, no student data).
export interface BackupMeta {
  id: string;
  kind: BackupKind;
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
  rows: BackupMeta[];
  lastAutoError: { at: string; message: string } | null;
}

export interface BackupVerifyResult {
  ok: boolean;
  reason?: string;
  docs?: number;
  collections?: number;
}