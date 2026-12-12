// src/components/fc-batch01/live/students/Activity3Student.tsx
'use client';

// Activity 3 on the phone / desktop: fill the six answers + name,
// submit, and the research-goal card floats up — save it as an image.
// Desktop keeps the slide layout (form left, live card right);
// phones stack everything.

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiDownload, FiSend } from 'react-icons/fi';
import { toPng } from 'html-to-image';
import { respondActivity, useActivityLive } from '@/lib/fc-batch01/activity-client';
import { GoalCardFace } from '../goal-cards/GoalCardFace';
import { Card, Countdown, Loading, StudentShell, SubmitButton, useAccepting, useClientToken, Waiting } from './StudentShell';

const PLACEHOLDERS: Record<string, string> = {
  area: 'e.g. Artificial Intelligence',
  problem: 'e.g. Brain tumor classification',
  why: 'e.g. Faster, more reliable diagnosis support',
  who: 'e.g. Radiologists and patients',
  skills: 'e.g. Python, deep learning, paper reading',
  achieve: 'e.g. A first conference paper, then an MSc',
};

export default function Activity3Student({ slug, heading }: { slug: string; heading: string }) {
  const token = useClientToken();
  const { view, mine, recordMine, error, offline, offset } = useActivityLive(slug, {
    enabled: Boolean(token),
    clientToken: token,
  });
  const accepting = useAccepting(view, offset.current);
  const [name, setName] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  if (!view?.goal) {
    return (
      <StudentShell heading={heading} sub="Activity 03 · Map Your Research Goal">
        <Loading error={error} />
      </StudentShell>
    );
  }

  const fields = view.goal.fields;
  const done = mine._card;
  const cardName = done?.name ?? name;
  const cardValues = done ?? values;
  const filled = fields.filter((f) => (values[f.key] ?? '').trim().length >= 2).length;
  const ready = name.trim().length >= 2 && filled === fields.length;

  const send = async () => {
    setBusy(true);
    setErr(null);
    const payload = { name: name.trim(), ...Object.fromEntries(fields.map((f) => [f.key, (values[f.key] ?? '').trim()])) };
    try {
      const v = await respondActivity(slug, { itemId: '_card', clientToken: token, payload });
      recordMine('_card', payload, v);
    } catch (e) {
      if ((e as { status?: number }).status === 409) recordMine('_card', payload);
      else setErr(e instanceof Error ? e.message : 'Could not submit');
    } finally {
      setBusy(false);
    }
  };

  const saveImage = async () => {
    if (!cardRef.current) return;
    setSaving(true);
    try {
      const url = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const a = document.createElement('a');
      a.href = url;
      a.download = `research-goal-card-${(cardName || 'me').replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.png`;
      a.click();
    } catch {
      setErr('Could not create the image — please take a screenshot instead.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StudentShell heading={heading} sub="Activity 03 · Map Your Research Goal" offline={offline} wide>
      {view.status === 'idle' ? (
        <div className="mx-auto max-w-xl">
          <Waiting text="Keep this page open. The form opens as soon as your instructor starts Activity 3." />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_440px]">
          {/* ---------------- form ---------------- */}
          <Card className={done ? 'order-2 lg:order-1' : ''}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="font-serif text-2xl">Map Your Research Goal</h1>
                <p className="mt-1 text-sm text-foreground-muted">
                  {done ? 'Submitted ✓ — your card is now on the class card table.' : 'Answer the six questions, then submit to get your card.'}
                </p>
              </div>
              {!done && <Countdown endsAt={view.windowEndsAt} offsetMs={offset.current} active={view.status === 'live'} />}
            </div>

            <label className="mt-5 block">
              <span className="text-[13px] font-semibold">Your name</span>
              <input
                value={done?.name ?? name}
                disabled={Boolean(done) || !accepting}
                onChange={(e) => setName(e.target.value.slice(0, 40))}
                placeholder="e.g. Rahim Uddin"
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[15px] outline-none focus:border-accent! focus:ring-2 focus:ring-accent/20 disabled:opacity-70"
              />
            </label>

            <div className="mt-4 grid gap-x-4 gap-y-4 sm:grid-cols-2">
              {fields.map((f, i) => (
                <label key={f.key} className="block">
                  <span className="text-[13px] font-semibold leading-snug">
                    <span className="mr-1.5 font-mono text-[11px] text-accent">{i + 1}.</span>
                    {f.label}
                  </span>
                  <input
                    value={done?.[f.key] ?? values[f.key] ?? ''}
                    disabled={Boolean(done) || !accepting}
                    onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value.slice(0, f.maxLength) }))}
                    placeholder={PLACEHOLDERS[f.key]}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-[15px] outline-none focus:border-accent! focus:ring-2 focus:ring-accent/20 disabled:opacity-70"
                  />
                </label>
              ))}
            </div>

            {err && <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
            {!done && (
              <div className="mt-5">
                <SubmitButton ready={ready && accepting} busy={busy} onClick={send}>
                  <FiSend className="h-4 w-4" />
                  {!accepting
                    ? view.status === 'ended'
                      ? 'Activity finished'
                      : 'Time’s up'
                    : ready
                      ? 'Submit & get my card'
                      : `Fill name + all six (${filled}/6)`}
                </SubmitButton>
              </div>
            )}
          </Card>

          {/* ---------------- card ---------------- */}
          <div className={done ? 'order-1 lg:order-2' : 'hidden lg:block'}>
            <AnimatePresence mode="wait">
              <motion.div
                key={done ? 'done' : 'preview'}
                initial={done ? { y: 80, opacity: 0, rotate: -4, scale: 0.9 } : { opacity: 0 }}
                animate={{ y: 0, opacity: 1, rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 120, damping: 14 }}
                className="lg:sticky lg:top-20"
              >
                <GoalCardFace
                  ref={cardRef}
                  name={cardName}
                  values={cardValues}
                  size="md"
                  footer="Research Foundation Course 2026 · Batch 01 · Research Ustad"
                />
                {done ? (
                  <button
                    type="button"
                    onClick={saveImage}
                    disabled={saving}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
                  >
                    <FiDownload className="h-4 w-4" /> {saving ? 'Preparing image…' : 'Save card as image'}
                  </button>
                ) : (
                  <p className="mt-3 text-center text-xs text-foreground-subtle">Live preview — fills as you type</p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}
    </StudentShell>
  );
}
