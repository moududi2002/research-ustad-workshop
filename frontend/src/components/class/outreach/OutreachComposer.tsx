// frontend/src/components/class/outreach/OutreachComposer.tsx
//
// Compose: 1 People -> 2 Message -> 3 Review & send.
// The message (not the people) is kept as a draft in this browser.
// ?template=<id> starts from a template, ?from=<campaign id> from an earlier message.

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiFileText,
  FiMail,
  FiMessageSquare,
  FiSave,
  FiSend,
  FiTrash2,
  FiZap,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import {
  getOutreachAudience,
  getOutreachCampaign,
  listOutreachTemplates,
  saveOutreachTemplate,
  sendOutreach,
  sendOutreachTest,
  type OutreachAudience,
  type OutreachChannel,
  type OutreachMessage,
  type OutreachTemplate,
} from '@/lib/class/classOutreachApi';
import { VARIABLES, fillText, htmlHasText, reachable, smsInfo, tokensIn, valueOf, variableLabel } from '@/lib/class/outreachText';
import { ErrorBox } from '../assess/AssessUi';
import { useClassUser } from '../shared/ClassGuard';
import ModalFrame, { inputClass } from '../shared/ModalFrame';
import { EmailPreview, PersonSwitcher, SmsPreview } from './MessagePreview';
import { EmailEditor, TokenField, VariableButton } from './OutreachEditors';
import { ChannelBadge, OutreachHeader, plural, readable } from './outreachUi';
import RecipientPicker, { type Picked } from './RecipientPicker';

const DRAFT_KEY = 'ru-outreach-draft-v1';

interface Draft {
  channel: OutreachChannel;
  subject: string;
  preheader: string;
  emailBody: string;
  smsBody: string;
  ctaOn: boolean;
  ctaLabel: string;
  ctaUrl: string;
}

const EMPTY: Draft = {
  channel: 'email',
  subject: '',
  preheader: '',
  emailBody: '',
  smsBody: '',
  ctaOn: false,
  ctaLabel: 'Open my dashboard',
  ctaUrl: 'https://workshop.researchustad.org/class/student',
};

const STEPS = ['People', 'Message', 'Review & send'];

// ?invite=lms (from Payments): ready-made "create your LMS account" message.
const DASHBOARD_URL = 'https://workshop.researchustad.org/class/student';

const INVITE: Partial<Draft> = {
  channel: 'sms',
  smsBody:
    `Dear {{first_name|Student}}, all Research Foundation Course classes, class links & resources will be in our LMS. ` +
    `Create your account with ID {{registration_id}} & update your profile: ${DASHBOARD_URL} -Research Ustad`,
  subject: '{{first_name|Student}}, create your Research Ustad LMS account',
  preheader: 'All classes, class links and resources will be in the LMS.',
  emailBody:
    '<p>Dear {{name|Student}},</p>' +
    '<p>Thank you for joining <strong>Research Foundation Course-2026 (Batch-01)</strong>. All our classes will run through the ' +
    'Research Ustad LMS: the class links, slides and resources will be given there.</p>' +
    '<p>You have not created your LMS account yet. It takes two minutes:</p>' +
    '<ol><li>Open your student dashboard with the button below.</li>' +
    '<li>Tap <strong>Create your account</strong> and enter your ID: <strong>{{registration_id}}</strong></li>' +
    '<li>Verify your email with the code we send, set a password, then update your profile (photo, phone, university).</li></ol>' +
    '<p>Please do it before the first class.</p>',
  ctaOn: true,
  ctaLabel: 'Open student dashboard',
  ctaUrl: DASHBOARD_URL,
};

function readDraft(): Draft {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

// yyyy-mm-ddThh:mm in local time (for <input type="datetime-local">)
const localInput = (date: Date) => {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
};

export default function OutreachComposer() {
  const user = useClassUser();
  const router = useRouter();
  const params = useSearchParams();
  const inviting = params.get('invite') === 'lms';

  const [audience, setAudience] = useState<OutreachAudience | null>(null);
  const [error, setError] = useState('');
  const [templates, setTemplates] = useState<OutreachTemplate[]>([]);

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [picked, setPicked] = useState<Record<string, Picked>>({});
  const [previewIndex, setPreviewIndex] = useState(0);

  const [later, setLater] = useState(false);
  const [sendAt, setSendAt] = useState(() => localInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [copyToMe, setCopyToMe] = useState(true);
  const [testTo, setTestTo] = useState('');
  const [testing, setTesting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [tplMenu, setTplMenu] = useState(false);
  const loaded = useRef(false);

  /* ------------------------------------------------------------- load */

  useEffect(() => {
    getOutreachAudience()
      .then(setAudience)
      .catch((e) => setError(apiError(e, 'Could not load Mail & SMS.')));
    listOutreachTemplates().then(setTemplates).catch(() => undefined);
  }, []);

  // Draft / template / earlier message, once.
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;

    const templateId = params.get('template');
    const fromId = params.get('from');

    if (inviting) {
      setDraft({ ...EMPTY, ...INVITE });
      return;
    }

    if (templateId) {
      listOutreachTemplates()
        .then((list) => {
          const t = list.find((x) => x.id === templateId);
          if (t) applyMessage(t.channel, t.subject, t.preheader, t.body, t.cta);
        })
        .catch(() => undefined);
      return;
    }

    if (fromId) {
      getOutreachCampaign(fromId)
        .then((c) => applyMessage(c.channel, c.subject, c.preheader, c.body, c.cta))
        .catch(() => toast.error('Could not open that message.'));
      return;
    }

    setDraft(readDraft());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the draft.
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch {
        /* private mode */
      }
    }, 500);
    return () => window.clearTimeout(t);
  }, [draft]);

  function applyMessage(
    channel: OutreachChannel,
    subject: string | null,
    preheader: string | null,
    body: string,
    cta: { label: string; url: string } | null,
  ) {
    setDraft((d) => ({
      ...d,
      channel,
      ...(channel === 'email'
        ? {
            subject: subject ?? '',
            preheader: preheader ?? '',
            emailBody: body,
            ctaOn: Boolean(cta),
            ctaLabel: cta?.label ?? d.ctaLabel,
            ctaUrl: cta?.url ?? d.ctaUrl,
          }
        : { smsBody: body }),
    }));
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  /* ---------------------------------------------------------- derived */

  const channel = draft.channel;
  const message: OutreachMessage = useMemo(
    () =>
      channel === 'email'
        ? {
            channel,
            subject: draft.subject,
            preheader: draft.preheader,
            body: draft.emailBody,
            cta: draft.ctaOn ? { label: draft.ctaLabel, url: draft.ctaUrl } : null,
          }
        : { channel, body: draft.smsBody },
    [channel, draft],
  );

  const people = useMemo(() => Object.values(picked), [picked]);
  const reach = useMemo(() => people.filter((p) => reachable(p, channel)), [people, channel]);
  const previewPerson = reach[previewIndex] ?? reach[0];

  useEffect(() => {
    if (previewIndex >= reach.length) setPreviewIndex(0);
  }, [reach.length, previewIndex]);

  const tokenInfo = useMemo(
    () => tokensIn(message.subject, message.preheader, message.body, message.cta?.label, message.cta?.url),
    [message],
  );

  // How many people would see an empty value.
  const gaps = useMemo(() => {
    const byKey = new Map<string, { key: string; missing: number }>();
    for (const use of tokenInfo.used) {
      if (use.fallback) continue;
      if (byKey.has(use.key)) continue;
      const missing = reach.filter((p) => !valueOf(p, use.key).trim()).length;
      if (missing) byKey.set(use.key, { key: use.key, missing });
    }
    return [...byKey.values()];
  }, [tokenInfo, reach]);

  const messageReady =
    channel === 'email'
      ? Boolean(draft.subject.trim()) && htmlHasText(draft.emailBody) && (!draft.ctaOn || (draft.ctaLabel.trim() && /^https?:\/\//.test(draft.ctaUrl.trim())))
      : Boolean(draft.smsBody.trim());

  const canNext = step === 0 ? reach.length > 0 : step === 1 ? messageReady && !tokenInfo.unknown.length : true;

  // SMS per person after their details are filled in: longest copy and total.
  const sms = useMemo(() => {
    if (channel !== 'sms') return null;
    const infos = (reach.length ? reach : [undefined]).map((p) => smsInfo(fillText(draft.smsBody, p)));
    const longest = infos.reduce((a, b) => (b.length > a.length ? b : a), infos[0]);
    return { length: longest.length, parts: longest.parts, total: reach.length ? infos.reduce((n, i) => n + i.parts, 0) : 0 };
  }, [channel, draft.smsBody, reach]);

  const contexts = useMemo(() => [...new Set(people.map((p) => p.ctx))], [people]);
  const audienceLabel = useMemo(() => {
    const labels = [...new Set(people.map((p) => p.ctxLabel))];
    return labels.length ? labels.join(' + ').slice(0, 200) : 'Chosen people';
  }, [people]);

  const context = useMemo(() => {
    if (contexts.length !== 1) return undefined;
    const [kind, a, b] = contexts[0].split(':');
    if (kind === 'course') return { courseId: a || undefined, batchId: b || undefined };
    if (kind === 'program') return { programKey: a };
    return undefined;
  }, [contexts]);

  /* ---------------------------------------------------------- actions */

  async function runTest() {
    setTesting(true);
    try {
      const res = await sendOutreachTest(message, testTo, previewPerson);
      toast.success(`Test sent to ${res.to}`);
    } catch (e) {
      toast.error(apiError(e, 'The test could not be sent.'));
    } finally {
      setTesting(false);
    }
  }

  async function send() {
    setSending(true);
    try {
      const campaign = await sendOutreach({
        message,
        people,
        context,
        audienceLabel,
        sendAt: later ? new Date(sendAt).toISOString() : undefined,
        copyToMe,
      });
      toast.success(campaign.status === 'scheduled' ? 'Scheduled.' : 'Sending started.');
      // The message is sent: start the next one clean.
      const fresh = { ...EMPTY, channel };
      setDraft(fresh);
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(fresh));
      router.push(`/class/admin/outreach/history?id=${campaign.id}`);
    } catch (e) {
      toast.error(apiError(e, 'Could not send.'));
      setSending(false);
      setConfirming(false);
    }
  }

  async function saveTemplate() {
    if (templateName.trim().length < 2) return toast.error('Give the template a name.');
    try {
      const t = await saveOutreachTemplate(templateName.trim(), message);
      setTemplates((list) => [t, ...list]);
      setSaveOpen(false);
      setTemplateName('');
      toast.success('Template saved.');
    } catch (e) {
      toast.error(apiError(e, 'Could not save the template.'));
    }
  }

  function clearMessage() {
    setDraft((d) => ({ ...EMPTY, channel: d.channel }));
    toast.success('Message cleared.');
  }

  if (error) return <ErrorBox message={error} />;

  if (!audience) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
        <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  const channelTemplates = templates.filter((t) => t.channel === channel);
  const notConfigured = channel === 'email' ? !audience.emailConfigured : !audience.smsConfigured;

  /* ----------------------------------------------------------- render */

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-28">
      <OutreachHeader
        title="Compose"
        text="Pick students, write once, and everyone gets their own copy — their name, Student ID and other details filled in."
      />

      {/* Channel + stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-soft" role="radiogroup" aria-label="Channel">
          {(['email', 'sms'] as const).map((c) => {
            const Icon = c === 'email' ? FiMail : FiMessageSquare;
            const on = channel === c;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set('channel', c)}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${on ? 'bg-[#263D55] text-white' : 'text-slate-600 hover:bg-[#F5F8FB]'}`}
              >
                <Icon aria-hidden="true" /> {c === 'email' ? 'Email' : 'SMS'}
              </button>
            );
          })}
        </div>

        <ol className="flex flex-wrap items-center gap-2 text-sm">
          {STEPS.map((label, i) => {
            const done = i < step;
            const now = i === step;
            const reachableStep = i <= step || (i === 1 && reach.length > 0) || (i === 2 && reach.length > 0 && messageReady);
            return (
              <li key={label} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!reachableStep}
                  onClick={() => setStep(i)}
                  aria-current={now ? 'step' : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-bold transition disabled:cursor-not-allowed ${
                    now ? 'bg-[#FBEDE8] text-[#263D55]' : done ? 'text-[#3A5A78] hover:bg-slate-100' : 'text-slate-400'
                  }`}
                >
                  <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${now ? 'bg-[#263D55] text-white' : done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                    {done ? <FiCheck aria-hidden="true" /> : i + 1}
                  </span>
                  {label}
                </button>
                {i < STEPS.length - 1 && <span className="hidden h-px w-6 bg-slate-200 sm:block" />}
              </li>
            );
          })}
        </ol>
      </div>

      {notConfigured && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <FiAlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" />
          <p>
            {channel === 'email'
              ? 'Email is not set up on the server (SMTP_HOST, SMTP_USER, SMTP_PASS). Messages will wait and then fail.'
              : 'SMS is not set up on the server (ZENDSMS_API_KEY, ZENDSMS_SENDER_ID). Messages will wait and then fail.'}
          </p>
        </div>
      )}

      {/* Step 1 */}
      {inviting && step === 0 && (
        <div className="rounded-2xl border border-[#E7D3CD] bg-[#FBF4F1] p-4 text-sm leading-6 text-slate-700">
          <b className="text-[#263D55]">Invite to the LMS.</b> Everyone confirmed for Batch-01 without an LMS account is already chosen, and a
          short SMS (and an email version) with the student dashboard link is written for you. Check the list, then press Next.
        </div>
      )}

      {step === 0 && (
        <RecipientPicker
          audience={audience}
          channel={channel}
          picked={picked}
          setPicked={setPicked}
          initialSource={inviting ? 'invite' : undefined}
          selectAllFirst={inviting}
        />
      )}

      {/* Step 2 */}
      {step === 1 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setTplMenu((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  <FiFileText aria-hidden="true" /> Use a template
                </button>
                {tplMenu && (
                  <div className="absolute left-0 top-full z-30 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    {channelTemplates.length ? (
                      <ul className="max-h-72 overflow-y-auto py-1">
                        {channelTemplates.map((t) => (
                          <li key={t.id}>
                            <button
                              type="button"
                              onClick={() => {
                                applyMessage(t.channel, t.subject, t.preheader, t.body, t.cta);
                                setTplMenu(false);
                                toast.success(`"${t.name}" loaded.`);
                              }}
                              className="block w-full px-4 py-2.5 text-left hover:bg-[#F5F8FB]"
                            >
                              <span className="block text-sm font-bold text-slate-800">{t.name}</span>
                              <span className="block truncate text-xs text-slate-500">{t.subject || t.body.replace(/<[^>]+>/g, ' ').slice(0, 80)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="p-4 text-sm text-slate-500">No {channel === 'email' ? 'email' : 'SMS'} templates yet. Write a message and save it as one.</p>
                    )}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setSaveOpen(true)} disabled={!messageReady} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                <FiSave aria-hidden="true" /> Save as template
              </button>
              <span className="flex-1" />
              <button type="button" onClick={clearMessage} className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-100">
                <FiTrash2 aria-hidden="true" /> Clear
              </button>
            </div>

            {channel === 'email' ? (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label htmlFor="o-subject" className="text-sm font-semibold text-slate-700">Subject</label>
                    <VariableButton onPick={(k) => set('subject', `${draft.subject}{{${k}}}`)} />
                  </div>
                  <TokenField id="o-subject" value={draft.subject} onChange={(v) => set('subject', v)} maxLength={200} placeholder="e.g. {{first_name}}, your class starts tomorrow" />
                </div>
                <div>
                  <label htmlFor="o-pre" className="mb-2 block text-sm font-semibold text-slate-700">
                    Preview line <span className="font-normal text-slate-400">— optional, shown after the subject in the inbox</span>
                  </label>
                  <TokenField id="o-pre" value={draft.preheader} onChange={(v) => set('preheader', v)} maxLength={200} placeholder="A short line that makes people open the email" />
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-700">Email</p>
                  <EmailEditor value={draft.emailBody} onChange={(v) => set('emailBody', v)} />
                  <p className="mt-2 text-xs text-slate-500">
                    Type <b className="text-[#D79A89]">@</b> to add a detail (name, Student ID …). Click a detail chip to set what shows when it is empty. Greeting and signature are added
                    automatically.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#F5F8FB] p-4">
                  <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                    <input type="checkbox" checked={draft.ctaOn} onChange={(e) => set('ctaOn', e.target.checked)} className="h-4 w-4 accent-[#263D55]" />
                    Add a button
                  </label>
                  {draft.ctaOn && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr]">
                      <input aria-label="Button text" value={draft.ctaLabel} maxLength={60} onChange={(e) => set('ctaLabel', e.target.value)} placeholder="Button text" className={inputClass} />
                      <input aria-label="Button link" value={draft.ctaUrl} maxLength={500} onChange={(e) => set('ctaUrl', e.target.value)} placeholder="https://…" className={inputClass} />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="o-sms" className="text-sm font-semibold text-slate-700">SMS</label>
                  <VariableButton onPick={(k) => set('smsBody', `${draft.smsBody}{{${k}}}`)} />
                </div>
                <TokenField
                  id="o-sms"
                  multiline
                  rows={8}
                  value={draft.smsBody}
                  onChange={(v) => set('smsBody', v)}
                  maxLength={1000}
                  placeholder={'Dear {{first_name}}, your class starts tomorrow at 8 PM. Student ID: {{student_id}}\n-Research Ustad'}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Type <b className="text-[#D79A89]">@</b> for a detail. Write <code className="rounded bg-slate-100 px-1">{'{{name|Student}}'}</code> to show “Student” when the name is empty.
                  </span>
                  <span className={`font-bold ${sms && sms.parts > 2 ? 'text-red-600' : 'text-slate-600'}`}>
                    longest {sms?.length ?? 0} chars · {sms?.parts ?? 0} SMS each
                  </span>
                </div>
              </div>
            )}

            {(tokenInfo.unknown.length > 0 || gaps.length > 0) && (
              <div className="space-y-2">
                {tokenInfo.unknown.length > 0 && (
                  <p className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <FiAlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>Unknown detail: {tokenInfo.unknown.map((u) => `{{${u}}}`).join(', ')}. Use one from the @ list.</span>
                  </p>
                )}
                {gaps.map((g) => (
                  <p key={g.key} className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    <FiAlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>
                      {plural(g.missing, 'person')} {g.missing === 1 ? 'has' : 'have'} no {variableLabel(g.key)} — they will see nothing there. Click the chip (or write{' '}
                      <code className="rounded bg-white px-1">{`{{${g.key}|…}}`}</code>) to show something else.
                    </span>
                  </p>
                ))}
              </div>
            )}

            <details className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
              <summary className="cursor-pointer font-bold text-[#263D55]">All details you can use</summary>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {VARIABLES.map((v) => (
                  <div key={v.key} className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F8FB] px-3 py-2">
                    <code className="text-xs font-bold text-[#263D55]">{`{{${v.key}}}`}</code>
                    <span className="truncate text-xs text-slate-500">
                      {v.label}: {previewPerson ? valueOf(previewPerson, v.key) || '—' : v.hint}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          </div>

          <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
            <PersonSwitcher people={reach} index={previewIndex} setIndex={setPreviewIndex} />
            {channel === 'email' ? (
              <EmailPreview message={message} person={previewPerson} height={520} />
            ) : (
              <SmsPreview body={draft.smsBody} person={previewPerson} total={sms?.total} />
            )}
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-soft">
              <div className="flex items-center gap-4 border-b border-slate-100 p-5">
                <ChannelBadge channel={channel} size="lg" />
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{channel === 'email' ? 'Email' : 'SMS'}</p>
                  <p className="truncate font-display text-lg font-extrabold text-[#263D55]">
                    {readable(channel === 'email' ? draft.subject : draft.smsBody).slice(0, 120)}
                  </p>
                </div>
              </div>
              <dl className="divide-y divide-slate-100 text-sm">
                <div className="flex flex-wrap justify-between gap-2 px-5 py-3.5">
                  <dt className="text-slate-500">To</dt>
                  <dd className="text-right font-semibold text-slate-800">
                    {plural(reach.length, 'person')}
                    {people.length - reach.length > 0 && (
                      <span className="block text-xs font-semibold text-amber-700">
                        {people.length - reach.length} skipped — no {channel === 'email' ? 'email' : 'valid mobile number'}
                      </span>
                    )}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 px-5 py-3.5">
                  <dt className="text-slate-500">List</dt>
                  <dd className="max-w-[70%] truncate text-right font-semibold text-slate-800">{audienceLabel}</dd>
                </div>
                {channel === 'email' ? (
                  <div className="flex flex-wrap justify-between gap-2 px-5 py-3.5">
                    <dt className="text-slate-500">Sender</dt>
                    <dd className="font-semibold text-slate-800">Research Ustad &lt;{audience.fromEmail || 'not set'}&gt;</dd>
                  </div>
                ) : (
                  <div className="flex flex-wrap justify-between gap-2 px-5 py-3.5">
                    <dt className="text-slate-500">SMS needed</dt>
                    <dd className="font-semibold text-slate-800">≈ {(sms?.total ?? 0).toLocaleString('en-IN')} (up to {sms?.parts ?? 1} each)</dd>
                  </div>
                )}
                {gaps.length > 0 && (
                  <div className="flex flex-wrap justify-between gap-2 px-5 py-3.5">
                    <dt className="text-slate-500">Empty details</dt>
                    <dd className="text-right text-xs font-semibold text-amber-700">
                      {gaps.map((g) => `${variableLabel(g.key)}: ${g.missing}`).join(' · ')}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <p className="text-sm font-bold text-[#263D55]">When</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => setLater(false)} aria-pressed={!later} className={`flex items-center gap-3 rounded-xl border p-4 text-left ${!later ? 'border-[#263D55] bg-[#F2F6FA]' : 'border-slate-200 hover:bg-slate-50'}`}>
                  <FiZap aria-hidden="true" className="text-[#D79A89]" />
                  <span>
                    <span className="block text-sm font-bold text-slate-800">Send now</span>
                    <span className="block text-xs text-slate-500">Starts in a few seconds</span>
                  </span>
                </button>
                <button type="button" onClick={() => setLater(true)} aria-pressed={later} className={`flex items-center gap-3 rounded-xl border p-4 text-left ${later ? 'border-[#263D55] bg-[#F2F6FA]' : 'border-slate-200 hover:bg-slate-50'}`}>
                  <FiCalendar aria-hidden="true" className="text-[#3A5A78]" />
                  <span>
                    <span className="block text-sm font-bold text-slate-800">Schedule</span>
                    <span className="block text-xs text-slate-500">Pick a date and time</span>
                  </span>
                </button>
              </div>
              {later && (
                <input
                  type="datetime-local"
                  aria-label="Send at"
                  value={sendAt}
                  min={localInput(new Date())}
                  onChange={(e) => setSendAt(e.target.value)}
                  className={`${inputClass} mt-3 sm:max-w-xs`}
                />
              )}
              {channel === 'email' && (
                <label className="mt-4 flex items-center gap-3 text-sm text-slate-700">
                  <input type="checkbox" checked={copyToMe} onChange={(e) => setCopyToMe(e.target.checked)} className="h-4 w-4 accent-[#263D55]" />
                  Send me a copy ({user.email})
                </label>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <p className="text-sm font-bold text-[#263D55]">Send a test first</p>
              <p className="mt-1 text-xs text-slate-500">
                Goes only to you, filled with {previewPerson ? `${previewPerson.name}'s` : 'sample'} details. Subject starts with [Test].
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  placeholder={channel === 'email' ? user.email : 'Your mobile number (01…)'}
                  aria-label="Test address"
                  className={`${inputClass} min-w-[14rem] flex-1`}
                />
                <button type="button" onClick={() => void runTest()} disabled={testing} className="inline-flex items-center gap-2 rounded-xl border border-[#263D55] px-5 py-3 text-sm font-bold text-[#263D55] hover:bg-[#F2F6FA] disabled:opacity-60">
                  <FiSend aria-hidden="true" /> {testing ? 'Sending…' : 'Send test'}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
            <PersonSwitcher people={reach} index={previewIndex} setIndex={setPreviewIndex} />
            {channel === 'email' ? (
              <EmailPreview message={message} person={previewPerson} height={520} />
            ) : (
              <SmsPreview body={draft.smsBody} person={previewPerson} total={sms?.total} />
            )}
          </div>
        </div>
      )}

      {/* Bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/90 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#263D55]">
              {plural(reach.length, 'person')} · {channel === 'email' ? 'Email' : 'SMS'}
            </p>
            <p className="truncate text-xs text-slate-500">
              {step === 0 && (reach.length ? 'Next: write the message' : 'Pick at least one person')}
              {step === 1 && (messageReady ? 'Next: check and send' : channel === 'email' ? 'Write the subject and the email' : 'Write the SMS')}
              {step === 2 && (later ? `Will be sent ${new Date(sendAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Ready to send')}
            </p>
          </div>
          {step > 0 && (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
              <FiArrowLeft aria-hidden="true" /> Back
            </button>
          )}
          {step < 2 ? (
            <button type="button" disabled={!canNext} onClick={() => setStep((s) => s + 1)} className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-6 py-3 text-sm font-bold text-white shadow-soft hover:bg-[#1d3045] disabled:cursor-not-allowed disabled:opacity-50">
              Next <FiArrowRight aria-hidden="true" />
            </button>
          ) : (
            <button type="button" disabled={!reach.length || !messageReady || sending} onClick={() => setConfirming(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#D79A89] px-6 py-3 text-sm font-extrabold text-[#263D55] shadow-soft hover:bg-[#cf8b78] disabled:opacity-50">
              {later ? <FiCalendar aria-hidden="true" /> : <FiSend aria-hidden="true" />} {later ? 'Schedule' : 'Send'} to {reach.length.toLocaleString('en-IN')}
            </button>
          )}
        </div>
      </div>

      {confirming && (
        <ModalFrame
          eyebrow={channel === 'email' ? 'Email' : 'SMS'}
          title={later ? 'Schedule this message?' : 'Send this message now?'}
          onClose={() => setConfirming(false)}
          busy={sending}
          footer={
            <>
              <button type="button" onClick={() => setConfirming(false)} disabled={sending} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
                Not yet
              </button>
              <button type="button" onClick={() => void send()} disabled={sending} className="inline-flex items-center gap-2 rounded-xl bg-[#263D55] px-6 py-3 text-sm font-bold text-white hover:bg-[#1d3045] disabled:opacity-60">
                <FiSend aria-hidden="true" /> {sending ? 'Sending…' : later ? 'Yes, schedule' : 'Yes, send'}
              </button>
            </>
          }
        >
          <p className="text-sm leading-6 text-slate-600">
            {channel === 'email' ? 'An email' : 'An SMS'} goes to <b>{plural(reach.length, 'person')}</b>
            {later ? ` on ${new Date(sendAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}.
            {channel === 'sms' && ` About ${(sms?.total ?? 0).toLocaleString('en-IN')} SMS will be used.`} You can stop the people who are still waiting from
            the “Sent &amp; scheduled” page, but anything already sent cannot be taken back.
          </p>
        </ModalFrame>
      )}

      {saveOpen && (
        <ModalFrame
          eyebrow="Template"
          title="Save this message as a template"
          onClose={() => setSaveOpen(false)}
          onSubmit={(e) => {
            e.preventDefault();
            void saveTemplate();
          }}
          footer={
            <>
              <button type="button" onClick={() => setSaveOpen(false)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-[#263D55] px-6 py-3 text-sm font-bold text-white">
                Save template
              </button>
            </>
          }
        >
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Name</span>
            <input autoFocus value={templateName} maxLength={80} onChange={(e) => setTemplateName(e.target.value)} placeholder="e.g. Class reminder" className={inputClass} />
          </label>
        </ModalFrame>
      )}
    </div>
  );
}
