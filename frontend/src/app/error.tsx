// path: frontend/src/app/error.tsx

'use client';

import { useEffect } from 'react';
import Image from 'next/image';

const SUPPORT_EMAIL = 'info@researchustad.org';

// The cap pops off once when the page opens, then only the bubbles move.
// People who ask for less motion get a still picture.
const motionCss = `
  .er-cap { transform-box: fill-box; transform-origin: center; animation: er-pop 1.1s cubic-bezier(0.2, 0.9, 0.3, 1.2) both; }
  .er-bubble { animation: er-rise 3.6s ease-in infinite; }
  .er-bubble-2 { animation-delay: 1.2s; }
  .er-bubble-3 { animation-delay: 2.4s; }
  @keyframes er-pop {
    from { transform: translate(-34px, 118px) rotate(-14deg); }
    to { transform: translate(0, 0) rotate(0deg); }
  }
  @keyframes er-rise {
    0% { transform: translateY(26px); opacity: 0; }
    25% { opacity: 1; }
    100% { transform: translateY(-46px); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .er-cap, .er-bubble { animation: none; }
  }
`;

export default function ErrorPage({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const mailHref =
    `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Problem on the workshop website')}` +
    (error.digest ? `&body=${encodeURIComponent(`Error code: ${error.digest}\n\n`)}` : '');

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#263D55] text-white">
      <style dangerouslySetInnerHTML={{ __html: motionCss }} />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[48px_48px]"
      />

      {/* Plain links on purpose: a full page load clears whatever broke. */}
      <header className="container-custom relative flex h-24 shrink-0 items-center">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/"
          className="flex items-center gap-3 rounded-xl focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white">
            <Image src="/images/RU_logo.png" alt="" width={34} height={34} priority />
          </span>
          <span className="font-display text-xl font-extrabold">Research Ustad</span>
        </a>
      </header>

      <div className="container-custom relative grid flex-1 content-center items-center gap-8 pb-14 pt-2 lg:grid-cols-2 lg:gap-12">
        <div className="order-2 lg:order-1">
          <h1 className="max-w-lg font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl sm:leading-tight">
            Something went wrong on this page
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
            Every experiment fails sometimes. Load the page again, and it will often work.
          </p>

          <div className="hero-btns mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
            {/* A real reload also fixes pages left open while the site was updated. */}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="hero-btn hero-btn-solid cursor-pointer"
            >
              Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="hero-btn hero-btn-plain">
              Go to home page
            </a>
          </div>

          <div className="mt-9 max-w-md border-l-4 border-[#C58F34] pl-4 text-sm leading-6 text-slate-300">
            <p>
              <strong className="font-semibold text-white">Were you making a payment?</strong>{' '}
              Don&rsquo;t pay a second time. Email{' '}
              <a
                href={mailHref}
                className="font-semibold text-white underline decoration-[#C99589] decoration-2 underline-offset-4 hover:decoration-white"
              >
                {SUPPORT_EMAIL}
              </a>{' '}
              and we will check it first.
            </p>
            {error.digest && <p className="mt-2">Error code: {error.digest}</p>}
          </div>
        </div>

        {/* A flask whose graduation cap has just popped off. */}
        <svg
          viewBox="30 0 480 540"
          aria-hidden="true"
          className="order-1 mx-auto max-h-[36dvh] w-full max-w-lg lg:order-2 lg:max-h-[68dvh]"
        >
          <ellipse cx="260" cy="520" rx="190" ry="12" fill="#182A3D" />

          <g fill="#F0C9BE">
            <circle className="er-bubble" cx="246" cy="164" r="11" />
            <circle className="er-bubble er-bubble-2" cx="280" cy="150" r="7" />
            <circle className="er-bubble er-bubble-3" cx="262" cy="136" r="9" />
          </g>

          {/* Glass, liquid, outline */}
          <path
            d="M212 214 V300 L98 474 Q76 514 122 514 H398 Q444 514 422 474 L308 300 V214 Z"
            fill="#182A3D"
          />
          <path
            d="M151 393 Q205 372 260 393 T369 393 L422 474 Q444 514 398 514 H122 Q76 514 98 474 Z"
            fill="#C99589"
          />
          <path
            d="M212 214 V300 L98 474 Q76 514 122 514 H398 Q444 514 422 474 L308 300 V214"
            fill="none"
            stroke="#F0C9BE"
            strokeWidth="22"
            strokeLinejoin="round"
          />
          <path d="M192 212 H328" stroke="#F0C9BE" strokeWidth="28" strokeLinecap="round" />

          {/* Eyes on the cap */}
          <circle cx="226" cy="412" r="28" fill="#fff" />
          <circle cx="294" cy="412" r="28" fill="#fff" />
          <circle cx="231" cy="399" r="12.5" fill="#182A3D" />
          <circle cx="299" cy="399" r="12.5" fill="#182A3D" />
          <ellipse cx="260" cy="464" rx="13" ry="16" fill="#182A3D" />

          <g className="er-cap">
            <g transform="rotate(16 300 70)">
              <path d="M236 74 V112 Q300 144 364 112 V74 Z" fill="#DCE4EC" />
              <path d="M300 26 L434 69 L300 112 L166 69 Z" fill="#fff" />
              <path
                d="M300 69 L396 83 V128"
                fill="none"
                stroke="#C58F34"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M389 126 H403 L407 160 H385 Z" fill="#C58F34" />
              <circle cx="300" cy="69" r="6.5" fill="#C58F34" />
            </g>
          </g>
        </svg>
      </div>
    </main>
  );
}
