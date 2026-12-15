// frontend/src/lib/class/classOutreachApi.ts
//
// Mail & SMS: audience lists, typed / pasted people, preview, test,
// sending, history and templates.

import { classApi } from './classApi';

export type OutreachChannel = 'email' | 'sms';

export type VariableKey =
  | 'name'
  | 'first_name'
  | 'student_id'
  | 'registration_id'
  | 'email'
  | 'phone'
  | 'university'
  | 'department'
  | 'course'
  | 'batch';

export interface OutreachVariable {
  key: VariableKey;
  label: string;
  sample: string;
}

export interface OutreachAudience {
  allStudents: number;
  courses: {
    id: string;
    title: string;
    status: string;
    students: number;
    batches: { id: string; name: string; code: string; status: string; active: number; total: number }[];
  }[];
  programs: { key: string; title: string; shortTitle: string; registrations: number }[];
  variables: OutreachVariable[];
  smsConfigured: boolean;
  emailConfigured: boolean;
  fromEmail: string;
}

export interface OutreachPerson {
  id: string;
  source: 'account' | 'registration' | 'manual';
  name: string;
  email: string;
  phone: string;
  studentId: string;
  registrationId: string;
  university: string;
  department: string;
  course: string;
  batch: string;
  status?: string;
}

export interface RecipientQuery {
  source: 'course' | 'program' | 'all' | 'invite';
  courseId?: string;
  batchId?: string;
  programKey?: string;
  status?: 'active' | 'completed' | 'current' | 'all';
}

export interface OutreachCta {
  label: string;
  url: string;
}

export interface OutreachMessage {
  channel: OutreachChannel;
  subject?: string;
  preheader?: string;
  body: string;
  cta?: OutreachCta | null;
}

export type PersonFields = Omit<OutreachPerson, 'id' | 'source' | 'status'>;

export interface CampaignStatusCounts {
  total: number;
  sent: number;
  failed: number;
  skipped: number;
  cancelled: number;
  pending: number;
}

export interface OutreachCampaign extends CampaignStatusCounts {
  id: string;
  channel: OutreachChannel;
  subject: string | null;
  preheader: string | null;
  cta: OutreachCta | null;
  body: string;
  audienceLabel: string;
  status: 'scheduled' | 'sending' | 'done' | 'cancelled';
  sendAt: string;
  smsParts: number | null;
  createdByName: string;
  createdAt: string;
  finishedAt: string | null;
}

export interface OutreachDeliveryRow {
  id: string;
  name: string;
  studentId: string;
  registrationId: string;
  university: string;
  to: string;
  status: 'queued' | 'sending' | 'sent' | 'failed' | 'skipped' | 'cancelled';
  error: string | null;
  sentAt: string | null;
  isCopy: boolean;
}

export interface OutreachCampaignDetail extends OutreachCampaign {
  deliveries: OutreachDeliveryRow[];
}

export interface OutreachTemplate {
  id: string;
  name: string;
  channel: OutreachChannel;
  subject: string | null;
  preheader: string | null;
  cta: OutreachCta | null;
  body: string;
  variables: VariableKey[];
  createdByName: string;
  updatedAt: string;
}

const clean = <T extends object>(params: T) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')) as T;

const personFields = (p: Partial<OutreachPerson>): PersonFields => ({
  name: p.name ?? '',
  email: p.email ?? '',
  phone: p.phone ?? '',
  studentId: p.studentId ?? '',
  registrationId: p.registrationId ?? '',
  university: p.university ?? '',
  department: p.department ?? '',
  course: p.course ?? '',
  batch: p.batch ?? '',
});

const messageBody = (m: OutreachMessage) => ({
  channel: m.channel,
  body: m.body,
  ...(m.channel === 'email'
    ? {
        subject: m.subject ?? '',
        preheader: m.preheader || undefined,
        cta: m.cta && (m.cta.label.trim() || m.cta.url.trim()) ? m.cta : undefined,
      }
    : {}),
});

export async function getOutreachAudience() {
  const { data } = await classApi.get<OutreachAudience>('/outreach/audience');
  return data;
}

export async function getOutreachRecipients(query: RecipientQuery) {
  const { data } = await classApi.get<{ people: OutreachPerson[]; label: string }>('/outreach/recipients', {
    params: clean(query),
  });
  return data;
}

export async function resolveOutreachPeople(text: string) {
  const { data } = await classApi.post<{ people: OutreachPerson[]; invalid: string[] }>('/outreach/resolve', { text });
  return data;
}

export async function previewOutreach(message: OutreachMessage, sample?: Partial<OutreachPerson>) {
  const { data } = await classApi.post<{ subject?: string; html?: string; text?: string }>('/outreach/preview', {
    ...messageBody(message),
    sample: sample ? personFields(sample) : undefined,
  });
  return data;
}

export async function sendOutreachTest(message: OutreachMessage, to: string, sample?: Partial<OutreachPerson>) {
  const { data } = await classApi.post<{ ok: boolean; to: string }>('/outreach/test', {
    ...messageBody(message),
    to: to.trim() || undefined,
    sample: sample ? personFields(sample) : undefined,
  });
  return data;
}

export interface SendInput {
  message: OutreachMessage;
  people: OutreachPerson[];
  context?: { courseId?: string; batchId?: string; programKey?: string };
  audienceLabel: string;
  sendAt?: string;
  copyToMe?: boolean;
}

export async function sendOutreach(input: SendInput) {
  // "u:" / "r:" people are rebuilt by the server; everyone else is sent as given.
  const isListed = (p: OutreachPerson) => /^[ur]:/.test(p.id);
  const listed = input.people.filter(isListed).map((p) => p.id);
  const manual = input.people.filter((p) => !isListed(p)).map(personFields);

  const { data } = await classApi.post<OutreachCampaign>('/outreach/campaigns', {
    ...messageBody(input.message),
    recipients: { ids: listed, manual, ...clean(input.context ?? {}) },
    audienceLabel: input.audienceLabel,
    sendAt: input.sendAt || undefined,
    copyToMe: input.message.channel === 'email' ? Boolean(input.copyToMe) : undefined,
  });
  return data;
}

export async function listOutreachCampaigns(params: { channel?: string; search?: string; page?: number }) {
  const { data } = await classApi.get<{
    page: number;
    pageSize: number;
    total: number;
    rows: OutreachCampaign[];
    stats: Record<OutreachChannel, { campaigns: number; sent: number; failed: number }>;
  }>('/outreach/campaigns', { params: clean(params) });
  return data;
}

export async function getOutreachCampaign(id: string) {
  const { data } = await classApi.get<OutreachCampaignDetail>(`/outreach/campaigns/${id}`);
  return data;
}

export async function retryOutreachCampaign(id: string) {
  const { data } = await classApi.post<OutreachCampaignDetail>(`/outreach/campaigns/${id}/retry`);
  return data;
}

export async function cancelOutreachCampaign(id: string) {
  const { data } = await classApi.post<OutreachCampaignDetail>(`/outreach/campaigns/${id}/cancel`);
  return data;
}

export async function listOutreachTemplates() {
  const { data } = await classApi.get<OutreachTemplate[]>('/outreach/templates');
  return data;
}

export async function saveOutreachTemplate(name: string, message: OutreachMessage, id?: string) {
  const body = { name, ...messageBody(message) };
  const { data } = id
    ? await classApi.patch<OutreachTemplate>(`/outreach/templates/${id}`, body)
    : await classApi.post<OutreachTemplate>('/outreach/templates', body);
  return data;
}

export async function deleteOutreachTemplate(id: string) {
  await classApi.delete(`/outreach/templates/${id}`);
}
