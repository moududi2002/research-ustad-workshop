// frontend/src/components/class/login/LoginMenu.tsx
//
// The "Login" entry of the public pages. One button, three doors:
// Student Portal, Teacher Login and Admin Dashboard.
//   variant="dropdown"  a small menu under the button (desktop header)
//   variant="sheet"     a popup that slides up from the bottom (mobile)
// Every door opens /login?as=... The account decides where the user lands.

'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiBookOpen, FiChevronDown, FiEdit3, FiLogIn, FiShield, FiX } from 'react-icons/fi';
import type { IconType } from 'react-icons';

interface Option {
  key: 'student' | 'teacher' | 'admin';
  title: string;
  text: string;
  href: string;
  icon: IconType;
}

const OPTIONS: Option[] = [
  { key: 'student', title: 'Student Portal', text: 'Classes, resources, exams and results', href: '/login?as=student', icon: FiBookOpen },
  { key: 'teacher', title: 'Teacher Login', text: 'Your classes, exams and grading', href: '/login?as=teacher', icon: FiEdit3 },
  { key: 'admin', title: 'Admin Dashboard', text: 'Courses, students, payments and reports', href: '/login?as=admin', icon: FiShield },
];

function OptionLink({ option, big, onPick }: { option: Option; big?: boolean; onPick: () => void }) {
  const Icon = option.icon;
  const student = option.key === 'student';

  return (
    <Link
      href={option.href}
      onClick={onPick}
      className={`group flex items-center gap-4 rounded-2xl border transition ${
        big ? 'px-4 py-4' : 'px-3.5 py-3'
      } ${
        student
          ? 'border-[#F0C9BE] bg-[#FDF6F3] hover:border-[#C99589]'
          : 'border-slate-200 bg-white hover:border-[#3A5A78] hover:bg-[#F5F8FB]'
      }`}
    >
      <span
        className={`flex shrink-0 items-center justify-center rounded-xl bg-[#263D55] text-white ${
          big ? 'h-12 w-12 text-xl' : 'h-10 w-10 text-lg'
        }`}
      >
        <Icon aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-bold text-[#263D55]">{option.title}</span>
        <span className="mt-0.5 block text-xs leading-5 text-slate-500">{option.text}</span>
      </span>
    </Link>
  );
}

export default function LoginMenu({
  variant,
  className = '',
}: {
  variant: 'dropdown' | 'sheet';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  // Escape closes (and gives the focus back to the button).
  useEffect(() => {
    if (!open) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', onKey);

    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Dropdown: a tap or click outside closes it.
  useEffect(() => {
    if (!open || variant !== 'dropdown') return;

    function onDown(event: MouseEvent | TouchEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);

    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [open, variant]);

  // Sheet: the page behind does not scroll while the popup is open.
  useEffect(() => {
    if (!open || variant !== 'sheet') return;

    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = before;
    };
  }, [open, variant]);

  const close = () => setOpen(false);

  if (variant === 'dropdown') {
    return (
      <div ref={wrapRef} className="relative">
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls="login-menu"
          onClick={() => setOpen((value) => !value)}
          className={
            className ||
            'inline-flex items-center gap-2 rounded-full bg-[#F0C9BE] px-5 py-2 text-sm font-bold text-[#263D55] transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#263D55]'
          }
        >
          Login
          <FiChevronDown aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div
            id="login-menu"
            className="absolute right-0 z-50 mt-3 w-80 space-y-2 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-2xl"
          >
            {OPTIONS.map((option) => (
              <OptionLink key={option.key} option={option} onPick={close} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={className}
      >
        <FiLogIn aria-hidden="true" /> Login
      </button>

      {/* Rendered on <body>, so an animated parent can never clip or move it. */}
      {mounted &&
        open &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center">
            <button
              type="button"
              aria-label="Close"
              onClick={close}
              className="absolute inset-0 bg-[#263D55]/60 backdrop-blur-[2px]"
              tabIndex={-1}
            />

            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="login-sheet-title"
              className="relative w-full max-w-md rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-3xl sm:pb-5"
            >
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="login-sheet-title" className="font-display text-xl font-extrabold text-[#263D55]">
                    Log in
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">Choose how you want to continue.</p>
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"
                >
                  <FiX className="text-xl" />
                </button>
              </div>

              <div className="mt-5 space-y-3">
                {OPTIONS.map((option) => (
                  <OptionLink key={option.key} option={option} big onPick={close} />
                ))}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}