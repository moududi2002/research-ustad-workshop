// frontend/src/lib/class/classFinanceApi.ts
//
// Investment & Earning: records, invoices and the report.

import { classApi } from './classApi';
import type { FileInfo } from './classFilesApi';

export type FinanceKind = 'investment' | 'earning';

export interface FinanceEntry {
  id: string;
  kind: FinanceKind;
  title: string;
  category: string;
  date: string;
  amountBdt: number;
  amountUsd: number | null;
  grossBdt: number | null;
  feeBdt: number | null;
  paidBy: string;
  method: string;
  reference: string;
  nextPaymentDate: string | null;
  validUntil: string | null;
  note: string;
  attachments: FileInfo[];
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceList {
  rows: FinanceEntry[];
  totals: { count: number; amountBdt: number; amountUsd: number; withoutInvoice: number };
  categories: string[];
}

export interface FinanceFilters {
  kind: FinanceKind;
  from?: string;
  to?: string;
  search?: string;
  category?: string;
}

// What the form sends. null / '' clears a field when editing.
export interface FinanceInput {
  kind?: FinanceKind;
  title: string;
  category: string | null;
  date: string;
  amountBdt: number;
  amountUsd: number | null;
  grossBdt?: number | null;
  paidBy?: string | null;
  method: string | null;
  reference: string | null;
  nextPaymentDate?: string | null;
  validUntil?: string | null;
  note: string | null;
  attachmentIds: string[];
}

export interface GroupRow {
  name: string;
  amount: number;
  usd: number;
  count: number;
  share: number;
}

export interface FinanceReport {
  period: { from: string | null; to: string | null };
  generatedAt: string;
  summary: {
    investmentBdt: number;
    earningBdt: number;
    netBdt: number;
    investmentUsd: number;
    earningUsd: number;
    feesBdt: number;
    investmentCount: number;
    earningCount: number;
    recoveryPercent: number | null;
    averageInvestment: number;
    largestInvestment: { title: string; amountBdt: number } | null;
    withoutInvoice: number;
  };
  allTime: { investmentBdt: number; earningBdt: number; balanceBdt: number; firstDate: string | null };
  openingBalance: number;
  months: { month: string; investment: number; earning: number; net: number; balance: number }[];
  years: { year: number; investment: number; earning: number; net: number; count: number }[];
  investmentByCategory: GroupRow[];
  earningBySource: GroupRow[];
  investmentByPayer: GroupRow[];
  renewals: {
    id: string;
    title: string;
    category: string;
    nextPaymentDate: string;
    daysLeft: number;
    lastAmountBdt: number;
    lastAmountUsd: number | null;
  }[];
  ledger: (FinanceEntry & { balance: number })[];
}

const clean = <T extends object>(params: T) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')) as T;

export async function listFinance(filters: FinanceFilters) {
  const { data } = await classApi.get<FinanceList>('/finance/entries', { params: clean(filters) });
  return data;
}

export async function createFinance(input: FinanceInput & { kind: FinanceKind }) {
  const { data } = await classApi.post<FinanceEntry>('/finance/entries', input);
  return data;
}

export async function updateFinance(id: string, input: Partial<FinanceInput>) {
  const { data } = await classApi.patch<FinanceEntry>(`/finance/entries/${id}`, input);
  return data;
}

export async function deleteFinance(id: string) {
  await classApi.delete(`/finance/entries/${id}`);
}

export async function getFinanceReport(range: { from?: string; to?: string }) {
  const { data } = await classApi.get<FinanceReport>('/finance/report', { params: clean(range) });
  return data;
}
