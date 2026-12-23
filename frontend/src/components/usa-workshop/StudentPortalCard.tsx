// frontend/src/components/usa-workshop/StudentPortalCard.tsx
//
// Confirmation page: the way into the LMS. People with an account log in and
// find the workshop in their dashboard; new people create an account with
// the registration ID they just received.

import Link from 'next/link';
import { FiLogIn } from 'react-icons/fi';

export default function StudentPortalCard({ registrationId }: { registrationId: string }) {
  return (
    <section className="rounded-2xl border border-[#3A5A78]/25 bg-white p-7 shadow-card sm:p-8">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#263D55] text-[#F0C9BE]">
          <FiLogIn aria-hidden="true" className="h-6 w-6" />
        </span>

        <div>
          <h2 className="font-display text-xl font-bold text-[#263D55]">Your workshop is in the Student Portal</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            Schedule, join button and resources are in your dashboard. If you already have an account with this email,
            the workshop is added to it automatically.
          </p>
        </div>
      </div>

      <Link
        href="/login?as=student"
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#3A5A78] px-6 py-4 font-bold text-white transition hover:bg-[#263D55]"
      >
        <FiLogIn aria-hidden="true" />
        Log in to Student Portal
      </Link>

      <p className="mt-4 text-center text-sm leading-6 text-slate-600">
        No account yet?{' '}
        <Link
          href={`/login/register?id=${encodeURIComponent(registrationId)}`}
          className="font-bold text-[#3A5A78] underline underline-offset-4 hover:text-[#263D55]"
        >
          Create it with your Registration ID
        </Link>
      </p>
    </section>
  );
}
