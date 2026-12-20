// frontend/src/app/research-foundation-course-2026/batch-02/checkout/page.tsx

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiLock,
  FiRefreshCw,
  FiTag,
} from 'react-icons/fi';
import Footer from '@/components/Footer';
import PayFooter from '@/components/PayFooter';
import {
  FlowCard,
  FlowHeader,
  FlowHero,
} from '@/components/batch-flow/BatchFlow';

const BASE = '/research-foundation-course-2026/batch-02';

type Registration = {
  registrationId: string;
  courseId: string;
  status: 'draft' | 'initiating' | 'pending' | 'paid' | 'confirmed';
  amount: number;
  originalAmount: number;
  pricingType: string;
  couponCode?: string | null;
  discountAmount?: number;
  invoiceNumber?: string | null;
  paymentUrl?: string | null;
  transactionId?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | null;
};

function money(amount: number) {
  return `৳${Number(amount || 0).toLocaleString('en-BD')}`;
}

async function readResponse(response: Response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message;

    throw new Error(message || 'Request failed');
  }

  return data;
}

export default function Batch02CheckoutPage() {
  const router = useRouter();

  const [registration, setRegistration] =
    useState<Registration | null>(null);

  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  const [couponCode, setCouponCode] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedRefund, setAcceptedRefund] = useState(false);

  const loadStatus = useCallback(async () => {
    const response = await fetch('/api/course/batch-02/status', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    const data = await readResponse(response);
    setRegistration(data);

    return data as Registration;
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch('/api/course/batch-02/status', {
          cache: 'no-store',
          credentials: 'same-origin',
        });

        const data = await readResponse(response);

        if (active) {
          setRegistration(data);

          // Paid users must continue to the confirmation step.
          if (
            data.status === 'paid' ||
            data.status === 'confirmed'
          ) {
            router.replace(`${BASE}/confirmation`);
          }
        }
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof Error
              ? error.message
              : 'Registration session not found',
          );

          router.replace(`${BASE}/register`);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [router]);

  async function applyCoupon() {
    if (!couponCode.trim()) {
      toast.error('Enter a coupon code');
      return;
    }

    setWorking(true);

    try {
      const response = await fetch('/api/course/batch-02/coupon/apply', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: couponCode.trim(),
        }),
      });

      const result = await readResponse(response);

      await loadStatus();

      setCouponCode(result.couponCode || couponCode.toUpperCase());
      toast.success('Coupon applied successfully');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Coupon could not be applied',
      );
    } finally {
      setWorking(false);
    }
  }

  async function removeCoupon() {
    setWorking(true);

    try {
      const response = await fetch('/api/course/batch-02/coupon/remove', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      await readResponse(response);

      setCouponCode('');
      await loadStatus();

      toast.success('Coupon removed');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to remove coupon',
      );
    } finally {
      setWorking(false);
    }
  }

  async function startPayment() {
    if (!acceptedTerms || !acceptedRefund) {
      toast.error('Accept both policies before proceeding');
      return;
    }

    setWorking(true);

    try {
      const response = await fetch('/api/course/batch-02/initiate', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          termsAccepted: true,
          refundPolicyAccepted: true,
        }),
      });

      const result = await readResponse(response);

      if (
        typeof result.paymentUrl !== 'string' ||
        !result.paymentUrl.startsWith('https://')
      ) {
        throw new Error('Invalid payment checkout URL');
      }

      // Redirect only to the HTTPS checkout URL returned by the backend.
      window.location.assign(result.paymentUrl);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to initiate payment',
      );

      setWorking(false);
    }
  }

  async function continueExistingPayment() {
    if (!registration?.paymentUrl) {
      await checkPayment();
      return;
    }

    window.location.assign(registration.paymentUrl);
  }

  // After a failed/cancelled PayStation attempt: let the participant pay again.
  async function startNewPayment() {
    setWorking(true);

    try {
      const response = await fetch('/api/course/batch-02/payment/retry', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const result = await readResponse(response);

      await loadStatus();

      if (result.status === 'paid' || result.status === 'confirmed') {
        router.replace(`${BASE}/payment-verifying`);
        return;
      }

      toast.success('You can start a new payment now');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to restart the payment',
      );
    } finally {
      setWorking(false);
    }
  }

  async function checkPayment() {
    setWorking(true);

    try {
      const response = await fetch('/api/course/batch-02/verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const result = await readResponse(response);

      await loadStatus();

      if (result.status === 'paid' || result.status === 'confirmed') {
        router.replace(`${BASE}/payment-verifying`);
      } else {
        toast('Payment is not verified yet. Please check again.');
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to verify payment',
      );
    } finally {
      setWorking(false);
    }
  }

    if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F8FB]">
        <div className="flex items-center gap-3 font-semibold text-[#3A5A78]">
          <FiRefreshCw aria-hidden="true" className="animate-spin" />
          Loading your registration...
        </div>
      </main>
    );
  }

  if (!registration) return null;

  const isPaid =
    registration.status === 'paid' ||
    registration.status === 'confirmed';

  const isPending =
    registration.status === 'pending' ||
    registration.status === 'initiating';

  const isDraft = registration.status === 'draft';

  const earlyBirdDiscount =
    registration.pricingType === 'early_bird'
      ? Math.max(
          0,
          registration.originalAmount -
            registration.amount -
            (registration.discountAmount || 0),
        )
      : 0;

  const canPay = !working && acceptedTerms && acceptedRefund;

  const payLabel = working
    ? 'Preparing Secure Checkout...'
    : `Proceed to PayStation — ${money(registration.amount)}`;

  return (
    <main className="min-h-screen bg-[#F5F8FB] text-slate-900">
      <FlowHeader
        label="SECURE CHECKOUT · BATCH-02"
        backHref={BASE}
        backLabel="Course Details"
      />

      <FlowHero
        eyebrow="Research Foundation Course-2026 · Batch-02"
        title="Review & Payment"
        subtitle="Review your registration and complete the payment securely through PayStation."
        step={1}
      />

      <div className="container-custom relative z-10 -mt-14 pb-16">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          {/* ------------------------------------------------ main column */}
          <div className="space-y-6">
            <FlowCard
              title="Your Registration"
              description="Your details are saved. Payment is the last step before confirmation."
            >
              <dl className="space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Temporary reference ID</dt>
                  <dd className="break-all text-right font-bold text-slate-900">
                    {registration.registrationId}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Pricing plan</dt>
                  <dd className="font-bold text-slate-900">
                    {registration.pricingType === 'early_bird'
                      ? 'Early Bird'
                      : 'Regular'}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Status</dt>
                  <dd>
                    <span className="rounded-full bg-[#F5F8FB] px-4 py-1.5 text-xs font-bold tracking-wide text-[#3A5A78]">
                      {registration.status.toUpperCase()}
                    </span>
                  </dd>
                </div>
              </dl>
            </FlowCard>

            {isDraft && (
              <>
                <FlowCard
                  step={1}
                  title="Coupon Code"
                  description="Have a coupon? Apply it before payment. This is optional."
                >
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative min-w-0 flex-1">
                      <FiTag
                        aria-hidden="true"
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        disabled={working || !!registration.couponCode}
                        placeholder="Enter coupon code"
                        maxLength={32}
                        className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm font-semibold uppercase tracking-wide text-slate-900 outline-hidden transition placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10 disabled:bg-slate-50"
                      />
                    </div>

                    {registration.couponCode ? (
                      <button
                        type="button"
                        disabled={working}
                        onClick={() => void removeCoupon()}
                        className="rounded-xl border border-red-200 px-6 py-3 font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        Remove Coupon
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={working}
                        onClick={() => void applyCoupon()}
                        className="rounded-xl bg-[#3A5A78] px-6 py-3 font-bold text-white transition hover:bg-[#263D55] disabled:opacity-50"
                      >
                        Apply Coupon
                      </button>
                    )}
                  </div>

                  {registration.couponCode && (
                    <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
                      <FiCheckCircle aria-hidden="true" />
                      Coupon {registration.couponCode} applied
                    </p>
                  )}
                </FlowCard>

                <FlowCard
                  step={2}
                  title="Terms & Policies"
                  description="Please read and accept both before proceeding to payment."
                >
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#B07468]">
                    Terms & Conditions
                  </h3>

                  <div className="mt-3 max-h-64 space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-[#F5F8FB] p-5 text-sm leading-7 text-slate-700">
                    <p>
                      <strong>1. Course Participation:</strong>{' '}
                      The course will be conducted through five weekly
                      live online sessions. Participants are responsible
                      for their own internet connection and participation.
                    </p>

                    <p>
                      <strong>2. Academic Integrity:</strong>{' '}
                      Participants must maintain academic integrity and
                      avoid plagiarism, fabrication, falsification,
                      and other forms of academic misconduct.
                    </p>

                    <p>
                      <strong>3. Course Materials:</strong>{' '}
                      Learning materials are provided for personal
                      educational use. Redistribution without permission
                      is not allowed.
                    </p>

                    <p>
                      <strong>4. Certificate:</strong>{' '}
                      Certificates are subject to the course participation
                      and assessment requirements set by Research Ustad.
                    </p>

                    <p>
                      <strong>5. Awards:</strong>{' '}
                      The Outstanding Research Learner Award is subject
                      to the course assessment criteria. Participation
                      does not guarantee an award.
                    </p>

                    <p>
                      <strong>6. Communication:</strong>{' '}
                      Official course updates may be shared through
                      registered email, WhatsApp, or other official
                      Research Ustad communication channels.
                    </p>

                    <p>
                      <strong>7. Publication:</strong>{' '}
                      The course provides educational guidance and does
                      not guarantee journal or conference acceptance.
                    </p>
                  </div>

                  <label className="mt-4 flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[#3A5A78]"
                    />
                    <span className="text-sm leading-7 text-slate-700">
                      I have read and accept the Terms & Conditions.
                    </span>
                  </label>

                  <h3 className="mt-8 text-sm font-bold uppercase tracking-wider text-[#B07468]">
                    Refund Policy
                  </h3>

                  <div className="mt-3 rounded-xl border border-slate-200 bg-[#F5F8FB] p-5 text-sm leading-7 text-slate-700">
                    Refund requests, where applicable, will be handled
                    according to the official Research Ustad refund
                    policy published for this course. Any applicable
                    deductions, payment gateway charges, or course
                    participation-related deductions will follow that
                    published policy. Please review the official policy
                    before making payment and contact Research Ustad for any clarifications. 
                    <a
                      href="https://researchustad.org/return-and-refund-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-700 underline hover:text-amber-900"
                    >
                      Read Refund Policy
                    </a>
                  </div>

                  <label className="mt-4 flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={acceptedRefund}
                      onChange={(e) => setAcceptedRefund(e.target.checked)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[#3A5A78]"
                    />
                    <span className="text-sm leading-7 text-slate-700">
                      I have read and accept the Refund Policy.
                    </span>
                  </label>
                </FlowCard>
              </>
            )}

            {isPending && (
              <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-soft sm:p-8">
                <div className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <FiAlertCircle aria-hidden="true" />
                  </span>

                  <div>
                    <h2 className="font-display text-xl font-bold text-amber-950">
                      Payment Pending
                    </h2>

                    <p className="mt-2 text-sm leading-7 text-amber-900">
                      Your payment session has already been created.
                      Continue to the existing payment page or check
                      the transaction status. Do not create another payment.
                    </p>

                    {registration.invoiceNumber && (
                      <p className="mt-3 break-all text-sm font-semibold text-amber-950">
                        Invoice: {registration.invoiceNumber}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {registration.paymentUrl && (
                    <button
                      type="button"
                      onClick={() => void continueExistingPayment()}
                      className="rounded-xl bg-[#3A5A78] px-5 py-4 font-bold text-white transition hover:bg-[#263D55]"
                    >
                      Continue Existing Payment
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={working}
                    onClick={() => void checkPayment()}
                    className="rounded-xl border border-amber-300 bg-white px-5 py-4 font-bold text-amber-950 transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    {working ? 'Checking...' : 'Check Payment Status'}
                  </button>
                </div>
                <div className="mt-5 border-t border-amber-200 pt-5">
                  <button
                    type="button"
                    disabled={working}
                    onClick={() => void startNewPayment()}
                    className="w-full rounded-xl border-2 border-[#3A5A78] bg-white px-5 py-3.5 font-bold text-[#3A5A78] transition hover:bg-[#F5F8FB] disabled:opacity-50"
                  >
                    {working ? 'Please wait...' : 'Payment failed or cancelled? Start a new payment'}
                  </button>

                  <p className="mt-2 text-xs leading-5 text-amber-900">
                    If your payment was cancelled or failed, this creates a
                    fresh payment session. If you already paid, we verify it
                    first and will not create a new one.
                  </p>
                </div>
              </section>
            )}

            {isPaid && (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-soft sm:p-8">
                <div className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <FiCheckCircle aria-hidden="true" />
                  </span>

                  <div>
                    <h2 className="font-display text-xl font-bold text-emerald-950">
                      Payment Verified
                    </h2>

                    <p className="mt-2 text-sm leading-7 text-emerald-900">
                      Your payment has been verified by PayStation.
                      Please keep your registration ID for future reference.
                    </p>
                  </div>
                </div>

                <dl className="mt-5 space-y-3 text-sm text-emerald-950">
                  <div className="flex justify-between gap-4">
                    <dt>Registration ID</dt>
                    <dd className="break-all font-bold">{registration.registrationId}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Amount paid</dt>
                    <dd className="font-bold">{money(registration.amount)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Transaction ID</dt>
                    <dd className="break-all font-bold">{registration.transactionId || 'Not available'}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Payment method</dt>
                    <dd className="font-bold">{registration.paymentMethod || 'Not available'}</dd>
                  </div>
                </dl>

                <p className="mt-5 text-xs leading-6 text-emerald-800">
                  Payment verification is complete. Final enrollment
                  confirmation and course access information will be
                  communicated by Research Ustad.
                </p>
              </section>
            )}
          </div>

          {/* ------------------------------------------- order summary */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
              <div className="bg-[#263D55] px-6 py-5 text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
                  Order summary
                </p>
                <h3 className="mt-1 font-display text-lg font-bold">
                  Research Foundation Course-2026
                </h3>
                <p className="mt-1 text-sm text-slate-300">
                  Batch-02 · Five Live Classes (Class-01 in 2 parts)
                </p>
              </div>

              <div className="space-y-3 p-6 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-600">Course fee</span>
                  <strong>{money(registration.originalAmount)}</strong>
                </div>

                {earlyBirdDiscount > 0 && (
                  <div className="flex justify-between gap-4 text-emerald-700">
                    <span>Early Bird discount</span>
                    <strong>-{money(earlyBirdDiscount)}</strong>
                  </div>
                )}

                {registration.discountAmount ? (
                  <div className="flex justify-between gap-4 text-emerald-700">
                    <span>
                      Coupon discount
                      {registration.couponCode ? ` (${registration.couponCode})` : ''}
                    </span>
                    <strong>-{money(registration.discountAmount)}</strong>
                  </div>
                ) : null}

                <div className="flex items-baseline justify-between gap-4 border-t border-slate-200 pt-4">
                  <span className="font-bold">Payable amount</span>
                  <strong className="font-display text-3xl text-[#263D55]">
                    {money(registration.amount)}
                  </strong>
                </div>

                {isDraft && (
                  <div className="hidden pt-3 lg:block">
                    <button
                      type="button"
                      disabled={!canPay}
                      onClick={() => void startPayment()}
                      className="w-full rounded-xl bg-[#3A5A78] px-6 py-4 text-base font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {payLabel}
                    </button>

                    {!acceptedTerms || !acceptedRefund ? (
                      <p className="mt-3 text-center text-xs text-slate-500">
                        Accept both policies to continue.
                      </p>
                    ) : null}
                  </div>
                )}

                <p className="flex items-start gap-2 pt-2 text-xs leading-5 text-slate-500">
                  <FiLock aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3A5A78]" />
                  Your payment is processed securely by PayStation. Enrollment
                  is not confirmed until payment is verified.
                </p>
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-10 text-center">
          <Link
            href={BASE}
            className="text-sm font-semibold text-[#3A5A78] hover:underline"
          >
            Back to Course Details
          </Link>
        </div>
      </div>

      {/* Mobile payment bar */}
      {isDraft && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 shadow-[0_-8px_24px_-12px_rgba(38,61,85,0.25)] backdrop-blur-sm lg:hidden">
          <div className="container-custom flex items-center gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Payable
              </p>
              <p className="font-display text-xl font-extrabold leading-tight text-[#263D55]">
                {money(registration.amount)}
              </p>
            </div>

            <button
              type="button"
              disabled={!canPay}
              onClick={() => void startPayment()}
              className="ml-auto rounded-xl bg-[#3A5A78] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {working ? 'Preparing...' : 'Proceed to Pay'}
            </button>
          </div>
        </div>
      )}

      <Footer />
      <PayFooter />

      {isDraft && <div className="h-20 lg:hidden" aria-hidden="true" />}
    </main>
  );
}