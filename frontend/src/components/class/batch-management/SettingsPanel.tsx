// frontend/src/components/class/batch-management/SettingsPanel.tsx
//
// Course page settings (fees, dates, registration on/off) and coupons of one
// batch. All times are Bangladesh time (UTC+6).

'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  createBatchCoupon,
  getBatchSettings,
  listBatchCoupons,
  setBatchCouponStatus,
  updateBatchSettings,
  type BatchCoupon,
  type BatchSettings,
  type CouponType,
  type ManagedBatch,
} from '@/lib/class/batchManagementApi';
import { formatDhaka, fromDhakaInput, toDhakaInput } from '@/lib/class/dhakaTime';
import { ErrorBox } from '../assess/AssessUi';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-hidden transition focus:border-[#3A5A78] focus:ring-4 focus:ring-[#3A5A78]/10';
const labelClass = 'mb-2 block text-sm font-semibold text-slate-700';

const taka = (value: number) => `৳${Number(value || 0).toLocaleString('en-US')}`;

const CLOSED_REASON: Record<string, string> = {
  manually_disabled: 'Turned off by an admin',
  expired: 'Closing date has passed',
  not_started: 'Opening date has not come yet',
};

const COUPON_TYPE: Record<CouponType, string> = {
  percentage: 'Percentage off',
  fixed: 'Fixed amount off',
  final_price: 'Final price',
};

type SettingsForm = {
  registrationEnabled: boolean;
  earlyBirdFee: string;
  regularFee: string;
  registrationOpensAt: string;
  earlyBirdEndsAt: string;
  registrationClosesAt: string;
  courseStartAt: string;
};

const emptyCoupon = { code: '', type: 'percentage' as CouponType, value: '', allowedEmail: '', expiresAt: '' };

function formOf(s: BatchSettings): SettingsForm {
  return {
    registrationEnabled: s.registration.registrationEnabled,
    earlyBirdFee: String(s.pricing.earlyBirdFee),
    regularFee: String(s.pricing.regularFee),
    registrationOpensAt: toDhakaInput(s.dates.registrationOpensAt),
    earlyBirdEndsAt: toDhakaInput(s.dates.earlyBirdEndsAt),
    registrationClosesAt: toDhakaInput(s.dates.registrationClosesAt),
    courseStartAt: toDhakaInput(s.dates.courseStartAt),
  };
}

export default function SettingsPanel({ batch }: { batch: ManagedBatch }) {
  const [settings, setSettings] = useState<BatchSettings | null>(null);
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [coupons, setCoupons] = useState<BatchCoupon[]>([]);
  const [couponForm, setCouponForm] = useState(emptyCoupon);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [updatingCoupon, setUpdatingCoupon] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [nextSettings, nextCoupons] = await Promise.all([
      getBatchSettings(batch.key),
      listBatchCoupons(batch.key),
    ]);

    setSettings(nextSettings);
    setForm(formOf(nextSettings));
    setCoupons(nextCoupons);
    setError('');
  }, [batch.key]);

  useEffect(() => {
    load().catch((err) => setError(apiError(err, 'Unable to load the batch settings.')));
  }, [load]);

  const update = (key: keyof SettingsForm, value: string | boolean) =>
    setForm((previous) => (previous ? { ...previous, [key]: value } : previous));

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form) return;

    const earlyBirdFee = Number(form.earlyBirdFee);
    const regularFee = Number(form.regularFee);

    if (!Number.isInteger(earlyBirdFee) || !Number.isInteger(regularFee) || earlyBirdFee < 1 || regularFee < 1) {
      toast.error('Enter valid course fees');
      return;
    }

    if (earlyBirdFee > regularFee) {
      toast.error('Early Bird fee cannot exceed Regular fee');
      return;
    }

    const opens = batch.supportsOpeningDate ? fromDhakaInput(form.registrationOpensAt) : null;
    const earlyBird = fromDhakaInput(form.earlyBirdEndsAt);
    const closes = fromDhakaInput(form.registrationClosesAt);
    const starts = fromDhakaInput(form.courseStartAt);

    if (!earlyBird || !closes || !starts || (batch.supportsOpeningDate && !opens)) {
      toast.error('Please provide all course dates');
      return;
    }

    if (opens && opens > closes) {
      toast.error('Registration cannot open after it closes');
      return;
    }

    if (earlyBird > closes) {
      toast.error('Early Bird deadline cannot be after registration closing date');
      return;
    }

    setSaving(true);

    try {
      const next = await updateBatchSettings(batch.key, {
        registrationEnabled: form.registrationEnabled,
        earlyBirdFee,
        regularFee,
        ...(opens ? { registrationOpensAt: opens } : {}),
        earlyBirdEndsAt: earlyBird,
        registrationClosesAt: closes,
        courseStartAt: starts,
      });

      setSettings(next);
      setForm(formOf(next));
      toast.success(`${batch.name} settings saved`);
    } catch (err) {
      toast.error(apiError(err, 'Unable to save the settings.'));
    } finally {
      setSaving(false);
    }
  }

  async function createCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const code = couponForm.code.trim().toUpperCase();
    const value = Number(couponForm.value);

    if (!/^[A-Z0-9_-]{4,32}$/.test(code)) {
      toast.error('Coupon code must contain 4–32 letters, numbers, - or _');
      return;
    }

    if (!Number.isInteger(value) || value < 1) {
      toast.error('Enter a valid coupon value');
      return;
    }

    if (couponForm.type === 'percentage' && value > 99) {
      toast.error('Percentage must be between 1 and 99');
      return;
    }

    if (value > 999) {
      toast.error('Value must not exceed 999');
      return;
    }

    const expiresAt = couponForm.expiresAt ? fromDhakaInput(couponForm.expiresAt) : null;

    setCreating(true);

    try {
      await createBatchCoupon(batch.key, {
        code,
        type: couponForm.type,
        value,
        ...(couponForm.allowedEmail.trim() ? { allowedEmail: couponForm.allowedEmail.trim() } : {}),
        ...(expiresAt ? { expiresAt } : {}),
      });

      setCouponForm(emptyCoupon);
      setCoupons(await listBatchCoupons(batch.key));
      toast.success('Coupon created');
    } catch (err) {
      toast.error(apiError(err, 'Unable to create the coupon.'));
    } finally {
      setCreating(false);
    }
  }

  async function toggleCoupon(coupon: BatchCoupon) {
    setUpdatingCoupon(coupon.code);

    try {
      await setBatchCouponStatus(batch.key, coupon.code, !coupon.active);
      setCoupons(await listBatchCoupons(batch.key));
      toast.success(coupon.active ? 'Coupon deactivated' : 'Coupon activated');
    } catch (err) {
      toast.error(apiError(err, 'Unable to update the coupon.'));
    } finally {
      setUpdatingCoupon(null);
    }
  }

  if (error) return <ErrorBox message={error} />;

  if (!settings || !form) {
    return (
      <p className="flex items-center gap-2 text-sm font-semibold text-[#3A5A78]">
        <FiRefreshCw aria-hidden="true" className="animate-spin" /> Loading settings...
      </p>
    );
  }

  const { registration, pricing } = settings;

  return (
    <div className="space-y-6">
      {/* Live status */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Registration</p>
          <p className={`mt-2 text-xl font-extrabold ${registration.isOpen ? 'text-emerald-700' : 'text-amber-700'}`}>
            {registration.isOpen ? 'Open' : 'Closed'}
          </p>
          {!registration.isOpen && registration.closedReason && (
            <p className="mt-1 text-xs text-slate-500">{CLOSED_REASON[registration.closedReason] ?? registration.closedReason}</p>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Current fee</p>
          <p className="mt-2 text-xl font-extrabold text-[#263D55]">{taka(pricing.currentFee)}</p>
          <p className="mt-1 text-xs text-slate-500">
            {pricing.pricingType === 'early_bird' ? 'Early Bird' : 'Regular'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Course starts</p>
          <p className="mt-2 text-base font-extrabold text-[#263D55]">{formatDhaka(settings.dates.courseStartAt)}</p>
        </div>
      </div>

      {/* Settings form */}
      <form onSubmit={saveSettings} className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-extrabold text-[#263D55]">Course page settings · {batch.name}</h2>
        <p className="mt-1 text-sm text-slate-500">All dates and times are Bangladesh time (UTC+6).</p>

        <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-[#F5F8FB] p-4">
          <input
            type="checkbox"
            checked={form.registrationEnabled}
            onChange={(e) => update('registrationEnabled', e.target.checked)}
            className="h-5 w-5 accent-[#3A5A78]"
          />
          <span className="text-sm font-semibold text-slate-800">
            Registration enabled
            <span className="block text-xs font-normal text-slate-500">
              Turn off to close registration at once, whatever the dates say.
            </span>
          </span>
        </label>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Early Bird fee (৳)</span>
            <input
              type="number"
              min={1}
              step={1}
              required
              className={inputClass}
              value={form.earlyBirdFee}
              onChange={(e) => update('earlyBirdFee', e.target.value)}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Regular fee (৳)</span>
            <input
              type="number"
              min={1}
              step={1}
              required
              className={inputClass}
              value={form.regularFee}
              onChange={(e) => update('regularFee', e.target.value)}
            />
          </label>

          {batch.supportsOpeningDate && (
            <label className="block">
              <span className={labelClass}>Registration opens</span>
              <input
                type="datetime-local"
                required
                className={inputClass}
                value={form.registrationOpensAt}
                onChange={(e) => update('registrationOpensAt', e.target.value)}
              />
            </label>
          )}
          <label className="block">
            <span className={labelClass}>Early Bird ends</span>
            <input
              type="datetime-local"
              required
              className={inputClass}
              value={form.earlyBirdEndsAt}
              onChange={(e) => update('earlyBirdEndsAt', e.target.value)}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Registration closes</span>
            <input
              type="datetime-local"
              required
              className={inputClass}
              value={form.registrationClosesAt}
              onChange={(e) => update('registrationClosesAt', e.target.value)}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Course starts</span>
            <input
              type="datetime-local"
              required
              className={inputClass}
              value={form.courseStartAt}
              onChange={(e) => update('courseStartAt', e.target.value)}
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#3A5A78] px-6 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save settings'}
          </button>
        </div>
      </form>

      {/* Coupons */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-extrabold text-[#263D55]">Coupons · {batch.name}</h2>
        <p className="mt-1 text-sm text-slate-500">A coupon only works for this batch.</p>

        <form onSubmit={createCoupon} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <label className="block">
            <span className={labelClass}>Code</span>
            <input
              required
              maxLength={32}
              className={`${inputClass} uppercase`}
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
              placeholder="RU2027"
            />
          </label>
          <label className="block">
            <span className={labelClass}>Type</span>
            <select
              className={inputClass}
              value={couponForm.type}
              onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value as CouponType })}
            >
              {Object.entries(COUPON_TYPE).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>{couponForm.type === 'percentage' ? 'Percent' : 'Amount (৳)'}</span>
            <input
              required
              type="number"
              min={1}
              max={couponForm.type === 'percentage' ? 99 : 999}
              className={inputClass}
              value={couponForm.value}
              onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Only for email (optional)</span>
            <input
              type="email"
              className={inputClass}
              value={couponForm.allowedEmail}
              onChange={(e) => setCouponForm({ ...couponForm, allowedEmail: e.target.value })}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Expires (optional)</span>
            <input
              type="datetime-local"
              className={inputClass}
              value={couponForm.expiresAt}
              onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-[#3A5A78] px-6 py-3 text-sm font-bold text-white hover:bg-[#263D55] disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create coupon'}
            </button>
          </div>
        </form>

        <div className="mt-6 overflow-x-auto">
          {coupons.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No coupons for {batch.name} yet.
            </p>
          ) : (
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Code</th>
                  <th className="py-3 pr-4">Discount</th>
                  <th className="py-3 pr-4">Only for</th>
                  <th className="py-3 pr-4">Expires</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon.code} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-bold text-[#263D55]">{coupon.code}</td>
                    <td className="py-3 pr-4">
                      {coupon.type === 'percentage'
                        ? `${coupon.value}% off`
                        : coupon.type === 'fixed'
                          ? `${taka(coupon.value)} off`
                          : `Pay ${taka(coupon.value)}`}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{coupon.allowedEmail || 'Anyone'}</td>
                    <td className="py-3 pr-4 text-slate-600">
                      {coupon.expiresAt ? formatDhaka(coupon.expiresAt) : 'No expiry'}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          coupon.expired
                            ? 'bg-slate-100 text-slate-500'
                            : coupon.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {coupon.expired ? 'Expired' : coupon.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={updatingCoupon === coupon.code}
                        onClick={() => void toggleCoupon(coupon)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#3A5A78] hover:bg-[#F5F8FB] disabled:opacity-50"
                      >
                        {coupon.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
