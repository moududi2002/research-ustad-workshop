// frontend/src/lib/class/classPaymentsApi.ts
//
// Payments (read only) for Admin and the student's own payment.

import { classApi } from './classApi';
import type { AvatarInfo } from './classProfileApi';

export type PaymentStatus = 'draft' | 'initiating' | 'pending' | 'paid' | 'confirmed';
export type PaymentEnv = 'live' | 'sandbox' | 'all';

export const STATUS_LABEL: Record<PaymentStatus, string> = {
  draft: 'Not started',
  initiating: 'Awaiting payment',
  pending: 'Awaiting payment',
  paid: 'Paid, not confirmed',
  confirmed: 'Confirmed',
};

export interface PaymentsOverview {
  env: PaymentEnv;
  batch?: string;
  batchName?: string;
  currency: string;
  collected: number;
  discount: number;
  average: number;
  counts: {
    registrations: number;
    received: number;
    confirmed: number;
    needsConfirmation: number;
    awaiting: number;
    draft: number;
  };
  pricing: { earlyBird: number; regular: number; withCoupon: number };
  lms: { withAccount: number; withoutAccount: number };
  byMethod: { method: string; count: number; amount: number }[];
  byMonth: { month: string; amount: number; count: number }[];
  topCoupons: { code: string; count: number; discount: number }[];
}

export interface PaymentRow {
  id: string;
  registrationId: string;
  fullName: string;
  email: string;
  status: PaymentStatus;
  environment: 'live' | 'sandbox';
  amount: number;
  originalAmount: number;
  discountAmount: number;
  couponCode: string | null;
  pricingType: 'early_bird' | 'regular' | null;
  paymentMethod: string | null;
  transactionId: string | null;
  invoiceNumber: string | null;
  paidAt: string | null;
  confirmedAt: string | null;
  createdAt: string | null;
  canReceipt: boolean;
  lms: { account: boolean; disabled: boolean; batches: string[]; userId?: string | null; avatar?: AvatarInfo };
}

export interface PaymentsList {
  page: number;
  pageSize: number;
  total: number;
  rows: PaymentRow[];
}

export type PaymentStatusFilter = 'received' | 'paid' | 'confirmed' | 'awaiting' | 'draft' | 'all';

export interface PaymentFilters {
  /** 'batch-01' (default), 'batch-02' … */
  batch: string;
  status: PaymentStatusFilter;
  env: PaymentEnv;
  lms: '' | 'none' | 'linked';
  search: string;
}

const query = (f: PaymentFilters) => ({
  batch: f.batch,
  status: f.status,
  env: f.env,
  lms: f.lms || undefined,
  search: f.search || undefined,
});

export async function getPaymentsOverview(env: PaymentEnv, batch: string) {
  const { data } = await classApi.get<PaymentsOverview>('/payments/overview', { params: { env, batch } });
  return data;
}

export interface PaymentBatch {
  key: string;
  courseName: string;
  batchName: string;
}

/** The batches with payments, Batch-01 first. */
export async function getPaymentBatches() {
  const { data } = await classApi.get<PaymentBatch[]>('/payments/batches');
  return data;
}

export async function getPayments(f: PaymentFilters, page: number) {
  const { data } = await classApi.get<PaymentsList>('/payments', {
    params: { ...query(f), page, limit: 20 },
  });
  return data;
}

export async function exportPayments(f: PaymentFilters) {
  const { data } = await classApi.get<{ truncated: boolean; rows: PaymentRow[] }>('/payments/export', {
    params: query(f),
  });
  return data;
}

/* ------------------------------------------------------------ receipts */

export type ReceiptSource = { kind: 'admin' | 'mine'; id: string; batch?: string };

export async function fetchReceipt(source: ReceiptSource): Promise<Blob> {
  const path = source.kind === 'mine' ? `/learn/payments/${source.id}/receipt` : `/payments/${source.id}/receipt`;
  const params = source.kind === 'admin' && source.batch ? { batch: source.batch } : undefined;
  const { data } = await classApi.get<Blob>(path, { responseType: 'blob', params });

  return new Blob([data], { type: 'application/pdf' });
}

export function receiptErrorText(error: unknown): string {
  const status = (error as { response?: { status?: number } })?.response?.status;

  if (status === 429) return 'Too many requests. Please wait a minute and try again.';
  if (status === 409) return 'The receipt is available after your enrollment is confirmed.';
  if (status === 404) return 'This receipt is not available.';
  if (status === 401 || status === 403) return 'Please log in again.';

  return 'Unable to prepare the receipt. Please try again.';
}

/* ------------------------------------------------------------- student */

export interface MyPayment {
  id: string;
  registrationId: string;
  courseName: string;
  batchName: string;
  status: PaymentStatus;
  currency: string;
  amount: number;
  originalAmount: number;
  discountAmount: number;
  couponCode: string | null;
  pricingType: 'early_bird' | 'regular' | null;
  paymentMethod: string | null;
  transactionId: string | null;
  invoiceNumber: string | null;
  paidAt: string | null;
  confirmedAt: string | null;
  canReceipt: boolean;
}

export async function getMyPayments() {
  const { data } = await classApi.get<{ rows: MyPayment[] }>('/learn/payments');
  return data.rows;
}