// frontend/src/components/class/login/AuthLayout.tsx
//
// Shared frame of the login and student-registration pages.

import Image from 'next/image';
import Link from 'next/link';
import { FiCheck } from 'react-icons/fi';

const POINTS = [
  'Live classes and recordings in one place',
  'Resources, assignments and exams',
  'Results and certificates',
];

export default function AuthLayout({
  title,
  subtitle,
  eyebrow = 'Student Portal',
  children,
}: {
  title: string;
  subtitle: string;
  eyebrow?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#F5F8FB] text-slate-900 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel */}
      <aside className="bg-[#263D55] px-6 py-10 text-white sm:px-10 lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-14">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/images/RU_logo.png"
            alt="Research Ustad"
            width={52}
            height={52}
            className="h-12 w-12 rounded-lg bg-white p-1"
          />
          <div>
            <p className="font-display text-lg font-bold leading-tight">
              Research Ustad
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
              Learning Platform
            </p>
          </div>
        </Link>

        <div className="mt-10 lg:mt-0">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
            <span className="h-px w-8 bg-[#F0C9BE]" aria-hidden="true" />
            {eyebrow}
          </p>

          <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl sm:leading-10">
            {title}
          </h1>

          <p className="mt-4 max-w-md text-base leading-7 text-slate-200">
            {subtitle}
          </p>

          <ul className="mt-8 hidden space-y-3 lg:block">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F0C9BE] text-[#263D55]">
                  <FiCheck aria-hidden="true" className="h-3.5 w-3.5" />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-10 hidden text-xs text-slate-400 lg:block">
          © {new Date().getFullYear()} Research Ustad
        </p>
      </aside>

      {/* Form panel */}
      <section className="flex items-start justify-center px-4 py-10 sm:px-8 lg:items-center lg:py-14">
        <div className="w-full max-w-lg">{children}</div>
      </section>
    </main>
  );
}