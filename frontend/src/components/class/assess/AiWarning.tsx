// frontend/src/components/class/assess/AiWarning.tsx
//
// The red warning of assignments where AI-written answers are not allowed.

import { FiAlertTriangle } from 'react-icons/fi';

export default function AiWarning() {
  return (
    <div role="alert" data-testid="ai-warning" className="flex items-start gap-3 rounded-2xl border-2 border-red-600 bg-red-50 p-4 text-red-800 sm:p-5">
      <FiAlertTriangle aria-hidden="true" size={24} className="mt-0.5 shrink-0 text-red-600" />
      <div className="min-w-0 text-sm leading-6">
        <p className="font-display text-base font-extrabold text-red-700">Do not use AI to write your answers</p>
        <p className="mt-1">
          If AI-written text is found in <strong>even one answer</strong>, your <strong>whole assignment will be cancelled</strong> and you will get 0 marks.
        </p>
        <p lang="bn" className="mt-1">
          একটি প্রশ্নের উত্তরেও AI-এর লেখা ধরা পড়লে <strong>পুরো অ্যাসাইনমেন্ট বাতিল</strong> হবে।
        </p>
      </div>
    </div>
  );
}

// The line a student ticks before sending.
export function AiPromise({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-red-200 bg-red-50/60 p-4 text-sm leading-6 text-slate-800">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-5 w-5 shrink-0 accent-red-600"
      />
      <span>
        This is my own work. I did not use AI to write any answer, and I understand that the whole assignment is cancelled if AI is found.
      </span>
    </label>
  );
}
