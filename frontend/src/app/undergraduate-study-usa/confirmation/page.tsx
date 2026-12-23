// frontend/src/app/undergraduate-study-usa/confirmation/page.tsx

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  FiCheckCircle,
  FiCopy,
  FiDownload,
  FiExternalLink,
  FiLogIn,
  FiMail,
  FiMessageCircle,
  FiRefreshCw,
  FiSmartphone,
} from 'react-icons/fi';
import Footer from '@/components/Footer';
import PayFooter from '@/components/PayFooter';
import {
  FlowCard,
  FlowHeader,
  FlowHero,
} from '@/components/batch-flow/BatchFlow';
import { dhakaDate, useBatchSettings } from '@/components/batch-flow/RegistrationWindow';
import StudentPortalCard from '@/components/usa-workshop/StudentPortalCard';
import { USA_API } from '@/data/usaUndergradRegistration';
import { USA_WORKSHOP_PATH } from '@/data/usaUndergradWorkshop';

import EnrollmentConfirmedPopup from '@/components/batch-flow/EnrollmentConfirmedPopup';

const BASE = USA_WORKSHOP_PATH;

// A verified payment confirms the enrollment on the server. While the record
// is still "paid", the page asks the server again (verify also confirms).
const CONFIRM_POLL_MS = 3000;
const CONFIRM_POLL_MAX = 10;

// Email / SMS badges are refreshed until both are sent or failed.
const NOTIFY_POLL_MS = 3000;
const NOTIFY_POLL_MAX = 20;

const popupKey = (id: string) => `ru_usa_confirmed_popup_${id}`;

type NotificationStatus =
  | 'pending'
  | 'sending'
  | 'sent'
  | 'failed';

type Registration = {
  registrationId: string;
  courseId: string;
  fullName: string;
  email: string;
  whatsapp: string;
  status: 'draft' | 'initiating' | 'pending' | 'paid' | 'confirmed';
  amount: number;
  originalAmount: number;
  pricingType: string;
  transactionId?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | null;
  confirmedAt?: string | null;
  notifications?: {
    email: NotificationStatus;
    sms: NotificationStatus;
  };
  whatsappGroupUrl?: string | null;
};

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

function money(amount: number) {
  return `৳${Number(amount || 0).toLocaleString('en-BD')}`;
}

function StatusBadge({
  status,
}: {
  status?: NotificationStatus;
}) {
  const styles: Record<string, string> = {
    sent: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    sending: 'bg-amber-50 text-amber-700 ring-amber-200',
    failed: 'bg-red-50 text-red-700 ring-red-200',
    pending: 'bg-slate-100 text-slate-600 ring-slate-200',
  };

  const value = status || 'pending';

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${
        styles[value] || styles.pending
      }`}
    >
      {value.toUpperCase()}
    </span>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-dashed border-slate-200 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="break-all text-sm font-bold text-slate-800 sm:text-right">
        {value || 'Not available'}
      </dd>
    </div>
  );
}



export default function UsaWorkshopConfirmationPage() {
  const router = useRouter();
  const { settings } = useBatchSettings(USA_API);

  const [registration, setRegistration] =
    useState<Registration | null>(null);

  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [confirmStalled, setConfirmStalled] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);

  // The popup is shown once per registration (not on every reload).
  const popupChecked = useRef(false);

  const loadStatus = useCallback(async () => {
    const response = await fetch(`${USA_API}/status`, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });

    const data = await readResponse(response);

    setRegistration(data);

    return data as Registration;
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch(`${USA_API}/status`, {
          credentials: 'same-origin',
          cache: 'no-store',
        });

        const data = await readResponse(response);

        if (!active) return;

        setRegistration(data);

        if (
          data.status !== 'paid' &&
          data.status !== 'confirmed'
        ) {
          router.replace(`${BASE}/checkout`);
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

  // Ask the server to verify again; a verified payment is confirmed there.
  const confirmNow = useCallback(async () => {
    const response = await fetch(`${USA_API}/verify`, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    await readResponse(response);

    return loadStatus();
  }, [loadStatus]);

  const status = registration?.status;
  const registrationId = registration?.registrationId;
  const emailStatus = registration?.notifications?.email;
  const smsStatus = registration?.notifications?.sms;

  // Paid but not confirmed yet: keep asking for a short while.
  useEffect(() => {
    if (status !== 'paid') return;

    let attempts = 0;
    let stopped = false;

    setConfirmStalled(false);

    const timer = window.setInterval(async () => {
      if (stopped) return;

      attempts += 1;

      try {
        const latest = await confirmNow();

        if (latest.status === 'confirmed') {
          window.clearInterval(timer);
          return;
        }
      } catch {
        // Try again on the next tick.
      }

      if (attempts >= CONFIRM_POLL_MAX) {
        window.clearInterval(timer);
        setConfirmStalled(true);
      }
    }, CONFIRM_POLL_MS);

    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [status, confirmNow]);

  // Confirmed: show the popup once, then follow the email / SMS delivery.
  useEffect(() => {
    if (status !== 'confirmed' || !registrationId || popupChecked.current) return;

    popupChecked.current = true;

    try {
      if (!window.sessionStorage.getItem(popupKey(registrationId))) {
        window.sessionStorage.setItem(popupKey(registrationId), '1');
        setPopupOpen(true);
      }
    } catch {
      setPopupOpen(true);
    }
  }, [status, registrationId]);

  useEffect(() => {
    if (status !== 'confirmed') return;

    const done = (value?: NotificationStatus) => value === 'sent' || value === 'failed';

    if (done(emailStatus) && done(smsStatus)) return;

    let attempts = 0;

    const timer = window.setInterval(() => {
      attempts += 1;

      void loadStatus().catch(() => undefined);

      if (attempts >= NOTIFY_POLL_MAX) window.clearInterval(timer);
    }, NOTIFY_POLL_MS);

    return () => window.clearInterval(timer);
  }, [status, emailStatus, smsStatus, loadStatus]);

  async function retryConfirmation() {
    setWorking(true);

    try {
      const latest = await confirmNow();

      if (latest.status === 'confirmed') {
        setConfirmStalled(false);
      } else {
        toast('Your payment is safe. Our team will confirm your enrollment shortly.');
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to confirm right now. Please try again.',
      );
    } finally {
      setWorking(false);
    }
  }

  async function downloadReceipt() {
    const endpoint = `${USA_API}/receipt`;

    // iPhone/iPad and Facebook/Messenger/WhatsApp in-app browsers often cannot
    // save a blob: URL. Let the browser download straight from the server
    // instead (the server already sends "Content-Disposition: attachment").
    const ua = navigator.userAgent;
    const needsNativeDownload =
      /iPad|iPhone|iPod/.test(ua) ||
      /FBAN|FBAV|FB_IAB|Instagram|Messenger|WhatsApp|Line\//i.test(ua);

    if (needsNativeDownload) {
      window.location.assign(endpoint);
      return;
    }

    setDownloading(true);

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.message || `Unable to download payment receipt (${response.status})`,
        );
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = objectUrl;
      link.download =
        `Research-Ustad-Receipt-${registration?.registrationId || 'Workshop'}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Do not revoke immediately: Safari/Firefox can cancel the download.
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);

      toast.success('Payment invoice downloaded');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Receipt download failed',
      );
    } finally {
      setDownloading(false);
    }
  }
      

    async function copyRegistrationId() {
    if (!registration?.registrationId) return;

    try {
      await navigator.clipboard.writeText(registration.registrationId);
      toast.success('Registration ID copied');
    } catch {
      toast.error('Unable to copy. Please copy it manually.');
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F8FB]">
        <div className="flex items-center gap-3 font-semibold text-[#3A5A78]">
          <FiRefreshCw aria-hidden="true" className="animate-spin" />
          Loading your enrollment...
        </div>
      </main>
    );
  }

  if (!registration) return null;

  const confirmed = registration.status === 'confirmed';
  const paid = registration.status === 'paid';

  const nextSteps = [
    {
      icon: FiMail,
      title: 'Check your email and SMS',
      text: 'Your confirmation and payment invoice are sent to your registered email address and phone number.',
    },
    {
      icon: FiMessageCircle,
      title: 'Join the workshop WhatsApp group',
      text: 'Workshop announcements and the Zoom link are shared in the group.',
    },
    {
      icon: FiLogIn,
      title: 'Log in to the Student Portal',
      text: 'Your schedule, join button and resources for this workshop are in your dashboard.',
    },
    {
      icon: FiCheckCircle,
      title: 'Attend the live session',
      text: settings?.dates.courseStartAt
        ? `${dhakaDate(settings.dates.courseStartAt, true)} (Bangladesh time)`
        : 'The date will be shared by Research Ustad.',
    },
  ];

  return (
    <main className="min-h-screen bg-[#F5F8FB] text-slate-900">
      <EnrollmentConfirmedPopup
        open={popupOpen && confirmed}
        onClose={() => setPopupOpen(false)}
        registrationId={registration.registrationId}
        batchLabel="Undergraduate Study in the USA"
        email={registration.notifications?.email}
        sms={registration.notifications?.sms}
      />

      <FlowHeader
        label="WORKSHOP REGISTRATION"
        backHref={BASE}
        backLabel="Workshop Details"
      />

      <FlowHero
        eyebrow="Workshop · Undergraduate Study in the USA"
        title={
          confirmed
            ? 'Registration Confirmed'
            : paid
              ? 'Payment Successful'
              : 'Registration Status'
        }
        subtitle={
          confirmed
            ? 'Your payment has been verified and your registration is officially confirmed.'
            : 'Your payment has been verified. We are confirming your seat now.'
        }
        step={confirmed ? 3 : 2}
      >
        <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-[#F0C9BE] ring-1 ring-inset ring-white/20">
          <FiCheckCircle aria-hidden="true" />
          {confirmed ? 'Your seat is confirmed' : 'Payment verified'}
        </p>
      </FlowHero>

      <div className="container-custom relative z-10 -mt-14 pb-16">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          {/* ------------------------------------------------ main column */}
          <div className="space-y-6">
            {paid && !confirmed && (
              <FlowCard
                title={confirmStalled ? 'Payment received' : 'Confirming your enrollment'}
                description={
                  confirmStalled
                    ? 'Your payment is safe. Confirmation is taking longer than usual.'
                    : 'This takes a few seconds. Please keep this page open.'
                }
                className="border-amber-200"
              >
                {confirmStalled ? (
                  <>
                    <p className="text-sm leading-7 text-slate-600">
                      Your payment was verified, but the final confirmation
                      did not finish yet. You do not need to pay again. Try
                      once more, or the Research Ustad team will confirm it
                      for you and send your email and SMS.
                    </p>

                    <button
                      type="button"
                      onClick={() => void retryConfirmation()}
                      disabled={working}
                      className="mt-6 w-full rounded-xl bg-[#3A5A78] px-6 py-4 font-bold text-white transition hover:bg-[#263D55] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {working ? 'Checking...' : 'Check again'}
                    </button>
                  </>
                ) : (
                  <p className="flex items-center gap-3 text-sm font-semibold text-[#3A5A78]">
                    <FiRefreshCw aria-hidden="true" className="animate-spin" />
                    Generating your official registration ID...
                  </p>
                )}
              </FlowCard>
            )}

            {confirmed && (
              <>
                <StudentPortalCard registrationId={registration.registrationId} />

                {registration.whatsappGroupUrl ? (
                  <section className="overflow-hidden rounded-2xl bg-[#263D55] p-7 text-white shadow-card sm:p-8">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <FiMessageCircle aria-hidden="true" className="h-6 w-6" />
                        </span>

                        <div>
                          <h2 className="font-display text-xl font-bold">
                            Join the Official Workshop WhatsApp Group
                          </h2>
                          <p className="mt-2 text-sm leading-7 text-slate-200">
                            Get workshop announcements, the Zoom link and
                            answers from the team.
                          </p>
                        </div>
                      </div>

                      <a
                        href={registration.whatsappGroupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-4 font-bold text-white transition hover:bg-emerald-600"
                      >
                        Join WhatsApp Group
                        <FiExternalLink aria-hidden="true" />
                      </a>
                    </div>
                  </section>
                ) : (
                  <section className="rounded-2xl border border-[#3A5A78]/20 bg-white p-5 text-sm leading-7 text-slate-700 shadow-soft">
                    The official workshop WhatsApp group link will
                    be shared by Research Ustad. Please check your
                    registered email for future updates.
                  </section>
                )}

                <FlowCard
                  title="What happens next"
                  description="Your payment was verified and your registration has been completed."
                >
                  <ol className="relative space-y-6">
                    {nextSteps.map((item, index) => (
                      <li key={item.title} className="flex items-start gap-4">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5F8FB] text-[#3A5A78] ring-1 ring-inset ring-slate-200">
                          <item.icon aria-hidden="true" />
                        </span>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-[#B07468]">
                            Step {index + 1}
                          </p>
                          <p className="mt-0.5 font-bold text-slate-900">{item.title}</p>
                          <p className="mt-1 text-sm leading-6 text-slate-600">{item.text}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </FlowCard>

                <FlowCard
                  title="Notification Status"
                  description="Delivery status of your confirmation messages."
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5F8FB] text-[#3A5A78]">
                          <FiMail aria-hidden="true" />
                        </span>
                        <p className="font-bold">Email</p>
                      </div>
                      <StatusBadge status={registration.notifications?.email} />
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5F8FB] text-[#3A5A78]">
                          <FiSmartphone aria-hidden="true" />
                        </span>
                        <p className="font-bold">SMS</p>
                      </div>
                      <StatusBadge status={registration.notifications?.sms} />
                    </div>
                  </div>

                  <p className="mt-4 text-xs leading-6 text-slate-500">
                    If a notification is delayed or fails, the
                    Research Ustad team can resend it. SMS status
                    indicates provider acceptance, not handset delivery.
                  </p>

                  <button
                    type="button"
                    onClick={() => void downloadReceipt()}
                    disabled={downloading}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#3A5A78] bg-white px-6 py-4 font-bold text-[#3A5A78] transition hover:bg-[#F5F8FB] disabled:opacity-50"
                  >
                    <FiDownload aria-hidden="true" />
                    {downloading
                      ? 'Preparing PDF...'
                      : 'Download Payment Invoice (PDF)'}
                  </button>
                </FlowCard>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Link
                    href={BASE}
                    className="rounded-xl bg-[#3A5A78] px-6 py-4 text-center font-bold text-white transition hover:bg-[#263D55]"
                  >
                    Back to Workshop
                  </Link>

                  <a
                    href="https://researchustad.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border-2 border-[#3A5A78] bg-white px-6 py-4 text-center font-bold text-[#3A5A78] transition hover:bg-[#F5F8FB]"
                  >
                    Visit Research Ustad
                  </a>
                </div>
              </>
            )}
          </div>

          {/* ------------------------------------------- enrollment ticket */}
          <aside className="lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
              <div className="bg-[#263D55] px-6 py-5 text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
                  {confirmed ? 'Registration ID' : 'Temporary reference ID'}
                </p>

                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="break-all font-display text-xl font-extrabold">
                    {registration.registrationId}
                  </p>

                  <button
                    type="button"
                    onClick={() => void copyRegistrationId()}
                    aria-label="Copy registration ID"
                    className="shrink-0 rounded-lg bg-white/10 p-2.5 transition hover:bg-white/20"
                  >
                    <FiCopy aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-3 text-sm text-slate-300">
                  Undergraduate Study in the USA · Workshop-02
                </p>
              </div>

              <dl className="px-6 py-3">
                <DetailRow label="Participant" value={registration.fullName} />
                <DetailRow label="Email" value={registration.email} />
                <DetailRow label="Transaction ID" value={registration.transactionId} />
                <DetailRow label="Payment method" value={registration.paymentMethod} />
                <DetailRow label="Amount paid" value={money(registration.amount)} />
                <DetailRow
                  label="Payment date"
                  value={
                    registration.paidAt
                      ? new Date(registration.paidAt).toLocaleString(
                          'en-GB',
                          { timeZone: 'Asia/Dhaka' },
                        )
                      : null
                  }
                />
              </dl>
            </div>
          </aside>
        </div>
      </div>

      <Footer />
      <PayFooter />
    </main>
  );
}