// frontend/src/lib/class/batchManagementApi.ts
//
// LMS Batch Management: settings, coupons and participants of the public
// course batches (Research Foundation Course Batch-01, Batch-02, ...).

import { classApi } from './classApi';

export interface ManagedBatch {
  key: string;
  name: string;
  pageUrl: string;
  registerUrl: string;
  supportsOpeningDate: boolean;
}

export interface ManagedCourse {
  key: string;
  title: string;
  batches: ManagedBatch[];
}

export interface BatchOptions {
  courses: ManagedCourse[];
  default: { course: string; batch: string };
}

export interface BatchSettings {
  courseId: string;
  courseName: string;
  batchName: string;
  timezone: string;
  pricing: {
    currency: string;
    earlyBirdFee: number;
    regularFee: number;
    currentFee: number;
    originalPrice: number;
    pricingType: string;
  };
  dates: {
    registrationOpensAt?: string | null;
    // null = not announced yet.
    earlyBirdEndsAt: string | null;
    registrationClosesAt: string | null;
    courseStartAt: string | null;
  };
  registration: {
    isOpen: boolean;
    closedReason: string | null;
    registrationEnabled: boolean;
    expired: boolean;
  };
}

export interface BatchSettingsInput {
  registrationEnabled?: boolean;
  earlyBirdFee?: number;
  regularFee?: number;
  registrationOpensAt?: string;
  earlyBirdEndsAt?: string;
  registrationClosesAt?: string;
  courseStartAt?: string;
}

export type CouponType = 'final_price' | 'percentage' | 'fixed';

export interface BatchCoupon {
  code: string;
  type: CouponType;
  value: number;
  active: boolean;
  allowedEmail: string | null;
  expiresAt: string | null;
  expired: boolean;
  createdAt: string;
}

export type RegistrationStatus = 'draft' | 'initiating' | 'pending' | 'paid' | 'confirmed';
export type DeliveryStatus = 'pending' | 'sending' | 'sent' | 'failed';

export interface Participant {
  id: string;
  registrationId: string;
  fullName: string;
  email: string;
  whatsapp: string;
  academicStatus?: string;
  universityName?: string;
  department?: string;
  researchLevel?: string;
  higherStudyInterest?: string;
  preferredCountry?: string;
  // Workshop-02 (Undergraduate Study in the USA) only.
  targetIntake?: string;
  intendedMajor?: string;
  englishTestStatus?: string;
  satStatus?: string;
  question?: string;
  registrationSource?: string;
  status: RegistrationStatus;
  amount: number;
  originalAmount: number;
  couponCode: string | null;
  discountAmount: number;
  environment?: 'sandbox' | 'live';
  invoiceNumber: string | null;
  transactionId: string | null;
  paymentMethod: string | null;
  paidAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt?: string;
  notifications?: { email?: DeliveryStatus; sms?: DeliveryStatus };
  reminder?: { lastSentAt?: string; count?: number } | null;
}

export interface ParticipantPage {
  page: number;
  pageSize: number;
  total: number;
  overview: {
    total: number;
    awaitingPayment: number;
    paid: number;
    confirmed: number;
    revenue: number;
  };
  rows: Participant[];
}

const base = (batch: string) => `/batch-management/${encodeURIComponent(batch)}`;

export async function getBatchOptions() {
  const { data } = await classApi.get<BatchOptions>('/batch-management/options');

  return data;
}

export async function getBatchSettings(batch: string) {
  const { data } = await classApi.get<BatchSettings>(`${base(batch)}/settings`);

  return data;
}

export async function updateBatchSettings(batch: string, input: BatchSettingsInput) {
  const { data } = await classApi.patch<BatchSettings>(`${base(batch)}/settings`, input);

  return data;
}

export async function listBatchCoupons(batch: string) {
  const { data } = await classApi.get<BatchCoupon[]>(`${base(batch)}/coupons`);

  return data;
}

export async function createBatchCoupon(
  batch: string,
  input: { code: string; type: CouponType; value: number; allowedEmail?: string; expiresAt?: string },
) {
  const { data } = await classApi.post(`${base(batch)}/coupons`, input);

  return data;
}

export async function setBatchCouponStatus(batch: string, code: string, active: boolean) {
  const { data } = await classApi.patch(`${base(batch)}/coupons/${encodeURIComponent(code)}`, { active });

  return data;
}

export async function listParticipants(
  batch: string,
  params: { page: number; limit: number; search?: string; status?: string },
) {
  const { data } = await classApi.get<ParticipantPage>(`${base(batch)}/participants`, { params });

  return data;
}

type ParticipantAction =
  | 'confirm'
  | 'reminder'
  | 'resend-payment-email'
  | 'resend-enrollment-email'
  | 'resend-sms';

export async function participantAction(batch: string, id: string, action: ParticipantAction) {
  const { data } = await classApi.post<{ message?: string }>(
    `${base(batch)}/participants/${encodeURIComponent(id)}/${action}`,
  );

  return data;
}

export async function deleteParticipant(batch: string, id: string) {
  const { data } = await classApi.delete<{ message?: string; enrollmentRemoved?: boolean }>(
    `${base(batch)}/participants/${encodeURIComponent(id)}`,
  );

  return data;
}

export async function fetchParticipantReceipt(batch: string, id: string) {
  const { data } = await classApi.get<Blob>(
    `${base(batch)}/participants/${encodeURIComponent(id)}/receipt`,
    { responseType: 'blob' },
  );

  return new Blob([data], { type: 'application/pdf' });
}
