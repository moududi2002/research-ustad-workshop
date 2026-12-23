// path: frontend/src/app/not-found.tsx

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found',
};

// The zero looks around for the missing page. Kept here so the page needs no
// other file; people who ask for less motion get a still picture.
const motionCss = `
  .nf-pupils { animation: nf-look 7s ease-in-out infinite; }
  .nf-lids { transform-box: fill-box; transform-origin: center; animation: nf-blink 7s linear infinite; }
  .nf-tassel { transform-origin: 500px 92px; animation: nf-sway 7s ease-in-out infinite; }
  @keyframes nf-look {
    0%, 12%, 100% { transform: translate(0, 0); }
    20%, 38% { transform: translate(-11px, 3px); }
    48%, 68% { transform: translate(11px, 3px); }
    78% { transform: translate(0, 0); }
  }
  @keyframes nf-blink {
    0%, 82%, 86%, 100% { transform: scaleY(1); }
    84% { transform: scaleY(0.08); }
  }
  @keyframes nf-sway {
    0%, 12%, 100% { transform: rotate(0deg); }
    24% { transform: rotate(3deg); }
    52% { transform: rotate(-3deg); }
    78% { transform: rotate(0deg); }
  }
  @media (prefers-reduced-motion: reduce) {
    .nf-pupils, .nf-lids, .nf-tassel { animation: none; }
  }
`;

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-[#263D55] text-white">
      <style dangerouslySetInnerHTML={{ __html: motionCss }} />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[48px_48px]"
      />

      <header className="container-custom relative flex h-24 shrink-0 items-center">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-xl focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white">
            <Image src="/images/RU_logo.png" alt="" width={34} height={34} priority />
          </span>
          <span className="font-display text-xl font-extrabold">Research Ustad</span>
        </Link>
      </header>

      <div className="container-custom relative flex flex-1 flex-col justify-center gap-10 pb-14 pt-4 lg:gap-12">
        {/* 404: the zero is a graduate, like the figure in our logo. */}
        <svg
          viewBox="20 30 960 440"
          role="img"
          aria-label="404"
          className="mx-auto w-full max-w-4xl lg:max-h-[52dvh]"
        >
          <g
            fill="none"
            stroke="#F0C9BE"
            strokeWidth="68"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M206 162 L66 350 H296 M230 268 V430" />
            <path d="M844 162 L704 350 H934 M868 268 V430" />
          </g>

          <ellipse cx="500" cy="296" rx="116" ry="134" fill="#182A3D" stroke="#F0C9BE" strokeWidth="68" />

          <g className="nf-lids">
            <circle cx="466" cy="296" r="27" fill="#fff" />
            <circle cx="534" cy="296" r="27" fill="#fff" />
            <g className="nf-pupils" fill="#182A3D">
              <circle cx="466" cy="296" r="12" />
              <circle cx="534" cy="296" r="12" />
            </g>
          </g>

          {/* Graduation cap */}
          <path d="M404 112 V172 Q500 222 596 172 V112 Z" fill="#DCE4EC" />
          <path d="M500 40 L700 104 L500 168 L300 104 Z" fill="#fff" />
          <g className="nf-tassel">
            <path
              d="M500 104 L642 124 V196"
              fill="none"
              stroke="#C58F34"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M632 192 H652 L658 240 H626 Z" fill="#C58F34" />
          </g>
          <circle cx="500" cy="104" r="9" fill="#C58F34" />
        </svg>

        <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-md">
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              We can&rsquo;t find this page
            </h1>
            <p className="mt-3 text-base leading-7 text-slate-300">
              The link may be old, or the address may have a typing mistake. Your class is in
              your account:{' '}
              <Link
                href="/login"
                className="font-semibold text-white underline decoration-[#C99589] decoration-2 underline-offset-4 hover:decoration-white"
              >
                log in
              </Link>
              .
            </p>
          </div>

          <div className="hero-btns flex flex-col gap-3 sm:flex-row sm:gap-4">
            <Link href="/" className="hero-btn hero-btn-solid whitespace-nowrap">
              Go to home page
            </Link>
            <Link href="/#programs" className="hero-btn hero-btn-plain whitespace-nowrap">
              See all programs
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
