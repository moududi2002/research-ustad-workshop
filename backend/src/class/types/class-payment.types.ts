// backend/src/class/types/class-payment.types.ts
//
// The payment screens only READ the Batch-01 registrations (the records the
// PayStation flow already writes). Nothing about money is stored by the LMS.

export type PaymentEnvironment = 'live' | 'sandbox';

export type PaymentStatus = 'draft' | 'initiating' | 'pending' | 'paid' | 'confirmed';

export interface PaymentRow {
  id: string;
  registrationId: string;
  fullName: string;
  email: string;
  status: PaymentStatus;
  environment: PaymentEnvironment;
  amount: number;
  originalAmount: number;
  discountAmount: number;
  couponCode: string | null;
  pricingType: 'early_bird' | 'regular' | null;
  paymentMethod: string | null;
  transactionId: string | null;
  invoiceNumber: string | null;
  paidAt: Date | null;
  confirmedAt: Date | null;
  createdAt: Date | null;
}