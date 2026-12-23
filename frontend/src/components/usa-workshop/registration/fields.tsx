// frontend/src/components/usa-workshop/registration/fields.tsx
//
// Form controls of the workshop registration. Every control is a native input
// underneath, so the keyboard, autofill and screen readers work as usual.

'use client';

import type { InputHTMLAttributes, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { IconType } from 'react-icons';
import { FiAlertCircle } from 'react-icons/fi';

const SPRING = { type: 'spring' as const, stiffness: 460, damping: 34 };

/** The id of the element that gets focus when the answer needs fixing. */
export const fieldId = (name: string) => `usa-${name}`;
const errorId = (name: string) => `usa-${name}-error`;

/** A tick that draws itself. */
export function DrawnTick({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <motion.path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      />
    </svg>
  );
}

function ErrorText({ name, error }: { name: string; error: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {error && (
        <motion.p
          id={errorId(name)}
          role="alert"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="overflow-hidden text-sm font-medium text-red-700"
        >
          <span className="flex items-start gap-1.5 pt-2">
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function Optional() {
  return <span className="ml-2 font-normal text-slate-500">Optional</span>;
}

/* ------------------------------------------------------------------- text */

type TextFieldProps = {
  name: string;
  label: string;
  value: string;
  onValue: (value: string) => void;
  icon: IconType;
  hint?: string;
  error?: string | null;
  valid?: boolean;
  optional?: boolean;
  children?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'name' | 'value' | 'onChange' | 'children'>;

export function TextField({
  name,
  label,
  value,
  onValue,
  icon: Icon,
  hint,
  error = null,
  valid = false,
  optional = false,
  children,
  ...input
}: TextFieldProps) {
  const describedBy = [hint && `${fieldId(name)}-hint`, error && errorId(name)].filter(Boolean).join(' ');

  return (
    <div>
      <label htmlFor={fieldId(name)} className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
        {optional && <Optional />}
      </label>

      <div className="group relative">
        <Icon
          aria-hidden="true"
          className={`pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 transition-colors duration-200 group-focus-within:text-[#263D55] ${
            value ? 'text-[#3A5A78]' : 'text-slate-400'
          }`}
        />
        <input
          {...input}
          id={fieldId(name)}
          name={name}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`h-[52px] w-full rounded-xl border bg-white pl-11 pr-11 text-base text-slate-900 outline-hidden transition-[border-color,box-shadow] duration-200 placeholder:text-slate-400 focus:ring-4 ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10'
              : 'border-slate-300 hover:border-[#3A5A78]/60 focus:border-[#3A5A78] focus:ring-[#3A5A78]/15'
          }`}
        />
        <AnimatePresence>
          {valid && !error && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={SPRING}
              className="pointer-events-none absolute right-3.5 top-[14px] grid h-6 w-6 place-items-center rounded-full bg-emerald-50 text-emerald-700"
            >
              <DrawnTick className="h-3.5 w-3.5" />
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <ErrorText name={name} error={error} />
      {hint && (
        <p id={`${fieldId(name)}-hint`} className="mt-2 text-sm leading-5 text-slate-500">
          {hint}
        </p>
      )}
      {children}
    </div>
  );
}

export function LongTextField({
  name,
  label,
  value,
  onValue,
  placeholder,
  hint,
  maxLength,
}: {
  name: string;
  label: string;
  value: string;
  onValue: (value: string) => void;
  placeholder: string;
  hint: string;
  maxLength: number;
}) {
  return (
    <div>
      <label htmlFor={fieldId(name)} className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
        <Optional />
      </label>
      <textarea
        id={fieldId(name)}
        name={name}
        rows={2}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onValue(e.target.value)}
        aria-describedby={`${fieldId(name)}-hint`}
        // Grows with the question instead of scrolling inside a small box.
        className="field-sizing-content min-h-[84px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base leading-6 text-slate-900 outline-hidden transition-[border-color,box-shadow] duration-200 placeholder:text-slate-400 hover:border-[#3A5A78]/60 focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/15"
      />
      <p id={`${fieldId(name)}-hint`} className="mt-1.5 flex justify-between gap-4 text-sm text-slate-500">
        <span>{hint}</span>
        {value && <span className="tabular-nums">{maxLength - value.length} left</span>}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- choices */

type ChoiceProps = {
  name: string;
  legend: string;
  options: string[];
  value: string;
  onValue: (value: string) => void;
  error?: string | null;
};

function ChoiceGroup({ name, legend, error = null, children }: Pick<ChoiceProps, 'name' | 'legend' | 'error'> & { children: ReactNode }) {
  return (
    <fieldset aria-describedby={error ? errorId(name) : undefined}>
      <legend className="mb-3 text-sm font-semibold text-slate-700">{legend}</legend>
      {children}
      <ErrorText name={name} error={error} />
    </fieldset>
  );
}

function Radio({ name, option, first, value, onValue }: { name: string; option: string; first: boolean } & Pick<ChoiceProps, 'value' | 'onValue'>) {
  return (
    <input
      type="radio"
      id={first ? fieldId(name) : undefined}
      name={name}
      value={option}
      checked={value === option}
      onChange={() => onValue(option)}
      className="peer sr-only"
    />
  );
}

const FOCUS = 'has-focus-visible:ring-4 has-focus-visible:ring-[#3A5A78]/30';

/** Cards with an icon. The dark card slides to the chosen answer. */
export function CardChoice({ icons, ...props }: ChoiceProps & { icons: IconType[] }) {
  const { name, options, value, onValue } = props;

  return (
    <ChoiceGroup {...props}>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {options.map((option, i) => {
          const on = value === option;
          const Icon = icons[i % icons.length];

          return (
            <label
              key={option}
              className={`relative flex min-h-[60px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-200 ${FOCUS} ${
                on ? 'border-[#263D55]' : 'border-slate-200 bg-white hover:border-[#3A5A78]/50 hover:bg-[#F5F8FB]'
              }`}
            >
              <Radio name={name} option={option} first={i === 0} value={value} onValue={onValue} />
              {on && (
                <motion.span layoutId={`${name}-card`} transition={SPRING} className="absolute -inset-px rounded-xl bg-[#263D55]" />
              )}
              <span
                className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors duration-200 ${
                  on ? 'bg-white/15 text-[#F0C9BE]' : 'bg-[#EAF0F6] text-[#3A5A78]'
                }`}
              >
                <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
              </span>
              <span className={`relative flex-1 text-[15px] font-medium leading-5 transition-colors duration-200 ${on ? 'text-white' : 'text-slate-700'}`}>
                {option}
              </span>
              {on && (
                <span className="relative text-[#F0C9BE]">
                  <DrawnTick className="h-5 w-5" />
                </span>
              )}
            </label>
          );
        })}
      </div>
    </ChoiceGroup>
  );
}

/** Short answers in one row or a few wrapped rows. */
export function PillChoice(props: ChoiceProps) {
  const { name, options, value, onValue } = props;

  return (
    <ChoiceGroup {...props}>
      <div className="flex flex-wrap gap-2">
        {options.map((option, i) => {
          const on = value === option;
          return (
            <label
              key={option}
              className={`relative flex min-h-[46px] cursor-pointer items-center rounded-full border px-4 text-[15px] font-medium transition-colors duration-200 ${FOCUS} ${
                on ? 'border-[#263D55] text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-[#3A5A78]/50 hover:bg-[#F5F8FB]'
              }`}
            >
              <Radio name={name} option={option} first={i === 0} value={value} onValue={onValue} />
              {on && <motion.span layoutId={`${name}-pill`} transition={SPRING} className="absolute -inset-px rounded-full bg-[#263D55]" />}
              <span className="relative">{option}</span>
            </label>
          );
        })}
      </div>
    </ChoiceGroup>
  );
}

/**
 * Answers that have an order (a date line, or how far along someone is) as
 * points on a line that fills up to the chosen one. `aside` is the answer
 * that is not on the line, such as "Not decided yet".
 */
export function LineChoice({ aside, note, ...props }: ChoiceProps & { aside?: string; note?: string }) {
  const { name, options, value, onValue } = props;
  const stops = options.filter((option) => option !== aside);
  const chosen = stops.indexOf(value);
  const inset = 50 / stops.length;

  return (
    <ChoiceGroup {...props}>
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${stops.length}, minmax(0, 1fr))` }}>
        <div aria-hidden="true" className="absolute top-[17px] h-1 rounded-full bg-[#DCE5ED]" style={{ left: `${inset}%`, right: `${inset}%` }}>
          <motion.div
            className="h-full origin-left rounded-full bg-[#B07468]"
            initial={false}
            animate={{ scaleX: chosen > 0 ? chosen / (stops.length - 1) : 0 }}
            transition={{ duration: 0.45, ease: [0.45, 0, 0.2, 1] }}
          />
        </div>

        {stops.map((option, i) => {
          const on = i === chosen;
          const passed = i < chosen;
          return (
            <label key={option} className="group relative flex cursor-pointer flex-col items-center px-1 pb-1 text-center">
              <Radio name={name} option={option} first={i === 0} value={value} onValue={onValue} />
              <span
                className={`relative grid h-[38px] w-[38px] place-items-center rounded-full border-2 bg-white transition-colors duration-300 peer-focus-visible:ring-4 peer-focus-visible:ring-[#3A5A78]/30 ${
                  on ? 'border-[#263D55]' : passed ? 'border-[#B07468]' : 'border-[#C3D0DC] group-hover:border-[#3A5A78]'
                }`}
              >
                {on ? (
                  <motion.span layoutId={`${name}-dot`} transition={SPRING} className="absolute -inset-0.5 grid place-items-center rounded-full bg-[#263D55] text-[#F0C9BE]">
                    <DrawnTick className="h-[18px] w-[18px]" />
                  </motion.span>
                ) : (
                  <span className={`h-2.5 w-2.5 rounded-full transition-colors duration-300 ${passed ? 'bg-[#B07468]' : 'bg-[#C3D0DC] group-hover:bg-[#3A5A78]'}`} />
                )}
              </span>
              <span className={`mt-2 text-sm leading-[1.3] transition-colors duration-200 sm:text-[15px] ${on ? 'font-bold text-[#263D55]' : 'font-medium text-slate-600'}`}>
                {option}
              </span>
            </label>
          );
        })}
      </div>

      {(aside || note) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {aside && (
            <label
              className={`flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-200 ${FOCUS} ${
                value === aside ? 'border-[#263D55] bg-[#263D55] text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-[#3A5A78]/50'
              }`}
            >
              <Radio name={name} option={aside} first={false} value={value} onValue={onValue} />
              {value === aside && <DrawnTick />}
              {aside}
            </label>
          )}
          {note && (
            <p aria-live="polite" className="text-sm leading-5 text-[#3A5A78]">
              {note}
            </p>
          )}
        </div>
      )}
    </ChoiceGroup>
  );
}

/* ------------------------------------------------------------ certificate */

/** The name, as it will be printed, while it is being typed. */
export function CertificateName({ name }: { name: string }) {
  const shown = name.trim();

  return (
    <div aria-hidden="true" className="flex min-h-[112px] flex-col justify-center rounded-lg border-4 border-double border-[#C3D0DC] bg-[#FAFCFD] px-4 py-3 text-center">
      <p className="text-sm text-slate-500">Certificate of participation</p>
      <p
        className={`mt-1 break-words font-serif text-[22px] italic leading-7 transition-colors duration-300 ${shown ? 'text-[#263D55]' : 'text-slate-400'}`}
      >
        {shown || 'Your name'}
      </p>
      <motion.span
        className="mx-auto mt-2 h-px w-4/5 origin-center bg-[#B07468]"
        initial={false}
        animate={{ scaleX: shown.length >= 3 ? 1 : 0.25 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
    </div>
  );
}
