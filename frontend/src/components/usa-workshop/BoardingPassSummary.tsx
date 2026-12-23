// frontend/src/components/usa-workshop/BoardingPassSummary.tsx
//
// Side column of the registration form: the boarding pass from the workshop
// page, filled in with what the visitor types, plus the fee and the dates.

'use client';

import { FiCheckCircle } from 'react-icons/fi';

import { dhakaDate, money, type BatchSettings } from '@/components/batch-flow/RegistrationWindow';
import BoardingRoute from './BoardingRoute';

function Cell({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? 'col-span-2' : ''}`}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-bold leading-snug text-[#263D55]">{value}</dd>
    </div>
  );
}

export default function BoardingPassSummary({
  settings,
  name,
  status,
  intake,
}: {
  settings: BatchSettings | null;
  name: string;
  status: string;
  intake: string;
}) {
  const pricing = settings?.pricing;

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white text-[#263D55] shadow-card">
      <div className="bg-[#EAF0F6] px-6 pb-5 pt-6">
        <BoardingRoute />
      </div>

      {/* Tear line */}
      <div aria-hidden="true" className="relative h-0 border-t-2 border-dashed border-[#B9C8D6]">
        <span className="absolute -left-3 -top-3.5 h-6 w-6 rounded-full border border-slate-200 bg-[#F5F8FB]" />
        <span className="absolute -right-3 -top-3.5 h-6 w-6 rounded-full border border-slate-200 bg-[#F5F8FB]" />
      </div>

      <div className="px-6 pb-6 pt-6">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
          <Cell wide label="Student" value={name.trim() || 'Your name'} />
          <Cell label="Status" value={status || 'Not chosen yet'} />
          <Cell label="Target intake" value={intake || 'Not chosen yet'} />
          <Cell wide label="Live session" value={dhakaDate(settings?.dates.courseStartAt, true)} />
        </dl>

        {pricing && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-sm text-slate-600">
              {pricing.pricingType === 'early_bird' ? 'Early price' : 'Workshop fee'}
            </p>
            <p className="mt-1 flex items-baseline gap-3">
              <span className="font-display text-4xl font-extrabold">{money(pricing.currentFee)}</span>
              {pricing.originalPrice > pricing.currentFee && (
                <span className="text-lg text-slate-400 line-through">{money(pricing.originalPrice)}</span>
              )}
            </p>
            {pricing.pricingType === 'early_bird' && settings?.dates.earlyBirdEndsAt && (
              <p className="mt-1 text-sm text-slate-500">Until {dhakaDate(settings.dates.earlyBirdEndsAt)}</p>
            )}
          </div>
        )}

        <ul className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm leading-6 text-slate-700">
          {[
            'Live on Zoom: 2 hours + 30 min Q&A',
            'Access to this workshop in the Student Portal',
            'Workshop WhatsApp group',
            'Roadmap, checklist and participation certificate',
          ].map((item) => (
            <li key={item} className="flex gap-3">
              <FiCheckCircle aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[#B07468]" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
