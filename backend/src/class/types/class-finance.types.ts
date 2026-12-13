// backend/src/class/types/class-finance.types.ts
//
// Investment & Earning: money records entered by hand.
//   investment = money spent on Research Ustad (equipment, hosting, fees ...)
//   earning    = money settled into our account (course fees after the
//                payment gateway settled them, sponsorship ...)

import { ObjectId } from 'mongodb';

export type FinanceKind = 'investment' | 'earning';

export interface ClassFinanceEntry {
  _id: ObjectId;
  kind: FinanceKind;
  // Product / service (investment) or what the money is for (earning).
  title: string;
  // Purpose (investment) or source (earning), e.g. "Website Development".
  category?: string;
  // Purchase date (investment) or settlement date (earning).
  date: Date;
  // Amount in taka; the money that actually left / reached our account.
  amountBdt: number;
  // The same payment in US dollars, when it was billed in dollars.
  amountUsd?: number;
  // Earning: amount before the gateway / bank fee (fee = gross − settled).
  grossBdt?: number;
  // Investment: who paid (whose money went in).
  paidBy?: string;
  // bKash, card, bank transfer, PayStation ...
  method?: string;
  // Invoice / order / transaction number.
  reference?: string;
  // Investment: next renewal payment, and how long the subscription runs.
  nextPaymentDate?: Date;
  validUntil?: Date;
  note?: string;
  // Invoices / receipts (class_files, purpose finance_invoice).
  attachmentIds: ObjectId[];
  createdBy: string;
  createdByName?: string;
  createdAt: Date;
  updatedBy?: string;
  updatedAt: Date;
}
