// src/components/fc-batch01/admin/SettingRow.tsx — one on/off setting
'use client';

import { cn } from '@/lib/utils';

export function SettingRow({
  label,
  hint,
  on,
  busy,
  onChange,
}: {
  label: string;
  hint: string;
  on: boolean;
  busy?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="text-xs leading-relaxed text-foreground-subtle">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={busy}
        onClick={() => onChange(!on)}
        className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60', on ? 'bg-accent' : 'bg-foreground-subtle/40')}
      >
        <span className={cn('absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform', on && 'translate-x-5')} />
      </button>
    </div>
  );
}
