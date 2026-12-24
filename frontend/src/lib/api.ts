//frontend/src/lib/api.ts
import axios from 'axios';
import type { RegistrationFormData, RegistrationResponse, AdminStats } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
});

export async function submitRegistration(
  data: RegistrationFormData
): Promise<RegistrationResponse> {
  const response = await api.post<RegistrationResponse>('/registrations', data);
  return response.data;
}

const LAST_REGISTRATION = 'ru-last-registration';

type SavedRegistration = Pick<RegistrationResponse, 'registrationId' | 'fullName' | 'email'>;

/** Kept in this browser tab only, so the success page needs no public lookup. */
export function rememberRegistration({ registrationId, fullName, email }: RegistrationResponse) {
  try {
    sessionStorage.setItem(LAST_REGISTRATION, JSON.stringify({ registrationId, fullName, email }));
  } catch {
    // Storage is blocked: the page then shows the registration ID alone
  }
}

export function recallRegistration(id: string): SavedRegistration | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(LAST_REGISTRATION) || 'null');
    return saved?.registrationId === id ? saved : null;
  } catch {
    return null;
  }
}

export async function getAdminStats(): Promise<AdminStats> {
  const response = await api.get<AdminStats>('/admin/stats');
  return response.data;
}

export async function exportRegistrations(format: 'csv' | 'excel'): Promise<Blob> {
  const response = await api.get(`/admin/export?format=${format}`, {
    responseType: 'blob',
  });
  return response.data;
}

export default api;