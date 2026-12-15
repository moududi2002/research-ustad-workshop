// backend/src/class/services/class-outreach.service.ts
//
// Mail & SMS for Super Admin and Admins with "outreach.manage".
//
// Who can receive it:
//   course   : students enrolled in a course (one batch or all its batches)
//   program  : everyone who registered for a program (workshop, course),
//              also people who never opened an LMS account
//   all      : every student account
//   manual   : typed / pasted lines (name, email, phone, Student ID ...)
//
// Every message is stored as a campaign with one row per person; the
// background worker (ClassOutreachDeliveryService) sends the rows.

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { programOf, PROGRAMS } from '../config/class-programs.config';
import { ClassDatabaseService } from '../database/class-database.service';
import {
  OutreachMessageDto,
  OutreachPersonDto,
  OutreachRecipientsDto,
  PreviewOutreachDto,
  SaveOutreachTemplateDto,
  SendOutreachDto,
  TestOutreachDto,
} from '../dto/class-outreach.dto';
import { ClassBatch, ClassCourse, ClassEnrollment, EnrollmentStatus } from '../types/class-academic.types';
import {
  ClassOutreachCampaign,
  ClassOutreachDelivery,
  ClassOutreachTemplate,
  OUTREACH_VARIABLES,
  OutreachChannel,
  OutreachCta,
  OutreachVars,
} from '../types/class-outreach.types';
import { ClassStudentRecord } from '../types/class-student-registry.types';
import { ClassSessionUser, ClassUser } from '../types/class.types';
import { escapeRegex, normalizeStudentId } from '../utils/class-helpers';
import {
  cleanEmailHtml,
  firstNameOf,
  hasText,
  sampleVars,
  smsInfo,
  unknownVariables,
  usedVariables,
} from '../utils/outreach-render';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { normalizeBdPhone } from './class-certificate-delivery.service';
import {
  ClassOutreachDeliveryService,
  renderCampaignEmail,
  renderCampaignSms,
} from './class-outreach-delivery.service';
import { ClassPaymentsService } from './class-payments.service';

const EMAIL = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;
const MAX_SMS_LENGTH = 1000;
const MAX_SCHEDULE_DAYS = 60;

export interface OutreachPerson {
  // u:<account id> | r:<registration record id> | m:<line number>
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
  // Enrollment status (course lists only).
  status?: string;
}

interface Context {
  courseId?: string;
  batchId?: string;
  programKey?: string;
}

const oid = (value?: string) => (value && ObjectId.isValid(value) ? new ObjectId(value) : null);
const emailKey = (value?: string) => String(value || '').trim().toLowerCase();

function safePhone(value?: string) {
  try {
    return value ? normalizeBdPhone(value) : '';
  } catch {
    return '';
  }
}

// 8801712345678 -> 01712345678 (easier to read)
const localPhone = (value?: string) => {
  const phone = safePhone(value);
  return phone ? `0${phone.slice(3)}` : String(value || '').trim();
};

export function varsOf(person: Omit<OutreachPerson, 'id' | 'source'>): OutreachVars {
  return {
    name: person.name || '',
    first_name: firstNameOf(person.name || ''),
    email: person.email || '',
    phone: person.phone || '',
    student_id: person.studentId || '',
    registration_id: person.registrationId || '',
    university: person.university || '',
    department: person.department || '',
    course: person.course || '',
    batch: person.batch || '',
  };
}

const clip = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);

@Injectable()
export class ClassOutreachService {
  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly delivery: ClassOutreachDeliveryService,
    private readonly payments: ClassPaymentsService,
  ) {}

  /* ============================================================ audience */

  // Courses with their batches and student counts, and the programs.
  async audience() {
    const [courses, batches, counts, allStudents, programCounts] = await Promise.all([
      this.db.courses().find({}).sort({ createdAt: -1 }).toArray(),
      this.db.batches().find({}).sort({ createdAt: -1 }).toArray(),
      this.db
        .enrollments()
        .aggregate<{ _id: { batchId: ObjectId; status: string }; n: number }>([
          { $group: { _id: { batchId: '$batchId', status: '$status' }, n: { $sum: 1 } } },
        ])
        .toArray(),
      this.db.users().countDocuments({ role: 'student', status: 'active' }),
      this.db
        .students()
        .aggregate<{ _id: string; n: number }>([
          { $unwind: '$programs' },
          { $group: { _id: '$programs.key', n: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    const countOf = (batchId: ObjectId, status?: string) =>
      counts
        .filter((c) => c._id.batchId?.equals?.(batchId) && (!status || c._id.status === status))
        .reduce((sum, c) => sum + c.n, 0);

    return {
      allStudents,
      courses: courses.map((course) => {
        const own = batches.filter((b) => b.courseId.equals(course._id));
        return {
          id: course._id.toHexString(),
          title: course.title,
          status: course.status,
          students: own.reduce((sum, b) => sum + countOf(b._id, 'active'), 0),
          batches: own.map((b) => ({
            id: b._id.toHexString(),
            name: b.name,
            code: b.code,
            status: b.status,
            active: countOf(b._id, 'active'),
            total: countOf(b._id),
          })),
        };
      }),
      programs: PROGRAMS.map((p) => ({
        key: p.key,
        title: p.title,
        shortTitle: p.shortTitle,
        registrations: programCounts.find((c) => c._id === p.key)?.n ?? 0,
      })),
      variables: OUTREACH_VARIABLES,
      smsConfigured: Boolean(process.env.ZENDSMS_API_KEY && process.env.ZENDSMS_SENDER_ID),
      emailConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
      fromEmail: this.delivery.fromAddress(),
    };
  }

  /* ========================================================== recipients */

  private statusesFor(value?: string): EnrollmentStatus[] {
    switch (value) {
      case 'completed':
        return ['completed'];
      case 'current':
        return ['active', 'completed'];
      case 'all':
        return ['active', 'completed', 'suspended', 'dropped'];
      default:
        return ['active'];
    }
  }

  async recipients(query: {
    source?: string;
    courseId?: string;
    batchId?: string;
    programKey?: string;
    status?: string;
  }): Promise<{ people: OutreachPerson[]; label: string }> {
    // Paid & confirmed for Batch-01 but no LMS account yet: the people to
    // invite. Their details come from the registration form, so they are
    // sent as typed people ("m:" ids) and need no account.
    if (query.source === 'invite') {
      const rows = await this.payments.withoutAccount();
      const records = rows.length
        ? await this.db
            .students()
            .find({
              $or: [
                { emailNormalized: { $in: rows.map((r: any) => emailKey(r.email)) } },
                { aliases: { $in: rows.map((r: any) => r.registrationId).filter(Boolean) } },
              ],
            })
            .toArray()
        : [];
      const program = programOf('rfc-2026');

      const people: OutreachPerson[] = rows.map((r: any) => {
        const record =
          records.find((x) => x.emailNormalized === emailKey(r.email)) ??
          records.find((x) => r.registrationId && x.aliases?.includes(r.registrationId));

        return {
          id: `m:invite:${r.registrationId || r._id.toHexString()}`,
          source: 'registration',
          name: clip(r.fullName || record?.fullName, 120),
          email: emailKey(r.email || record?.email),
          phone: localPhone(r.whatsapp || record?.phone),
          studentId: record?.studentId || '',
          registrationId: clip(r.registrationId, 40),
          university: clip(r.universityName || record?.university, 160),
          department: clip(r.department || record?.department, 120),
          course: program?.title ?? 'Research Foundation Course-2026',
          batch: program?.shortTitle ?? 'Batch-01',
        };
      });

      return { people, label: 'Batch-01 confirmed — no LMS account' };
    }

    if (query.source === 'program') {
      const program = programOf(String(query.programKey || ''));
      if (!program) throw new BadRequestException('Choose a program.');

      const records = await this.db.students().find({ 'programs.key': program.key }).toArray();
      const people = await this.peopleFromRecords(records, { programKey: program.key });
      return { people, label: `${program.title} — registered` };
    }

    if (query.source === 'course') {
      const courseId = oid(query.courseId);
      if (!courseId) throw new BadRequestException('Choose a course.');

      const course = await this.db.courses().findOne({ _id: courseId });
      if (!course) throw new NotFoundException('Course not found');

      const batchId = oid(query.batchId);
      let batch: ClassBatch | null = null;
      if (batchId) {
        batch = await this.db.batches().findOne({ _id: batchId, courseId });
        if (!batch) throw new NotFoundException('Batch not found');
      }

      const statuses = this.statusesFor(query.status);
      const enrollments = await this.db
        .enrollments()
        .find({ courseId, ...(batch ? { batchId: batch._id } : {}), status: { $in: statuses } })
        .toArray();

      const userIds = [...new Map(enrollments.map((e) => [e.userId.toHexString(), e.userId])).values()];
      const people = await this.peopleFromUsers(userIds, {
        courseId: course._id.toHexString(),
        batchId: batch?._id.toHexString(),
      });

      const statusLabel = { active: 'active', completed: 'completed', current: 'active + completed', all: 'everyone' }[
        query.status ?? 'active'
      ] ?? 'active';

      return {
        people,
        label: `${course.title}${batch ? ` · ${batch.code}` : ' · all batches'} (${statusLabel})`,
      };
    }

    // Every student account.
    const users = await this.db
      .users()
      .find({ role: 'student', status: 'active' }, { projection: { _id: 1 } })
      .toArray();

    return {
      people: await this.peopleFromUsers(users.map((u) => u._id), {}),
      label: 'All students',
    };
  }

  // Student accounts -> people (with registration data and course / batch).
  private async peopleFromUsers(userIds: ObjectId[], context: Context): Promise<OutreachPerson[]> {
    if (!userIds.length) return [];

    const users = await this.db.users().find({ _id: { $in: userIds } }).toArray();
    const records = await this.db
      .students()
      .find({ emailNormalized: { $in: users.map((u) => u.emailNormalized) } })
      .toArray();
    const recordByEmail = new Map(records.map((r) => [r.emailNormalized, r]));

    const lookup = await this.enrollmentLookup(users.map((u) => u._id), context);

    return users
      .map((user) => this.personOf(user, recordByEmail.get(user.emailNormalized) ?? null, lookup, context))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  // Registration records -> people (account data when the person has one).
  private async peopleFromRecords(records: ClassStudentRecord[], context: Context): Promise<OutreachPerson[]> {
    if (!records.length) return [];

    const users = await this.db
      .users()
      .find({ emailNormalized: { $in: records.map((r) => r.emailNormalized) } })
      .toArray();
    const userByEmail = new Map(users.map((u) => [u.emailNormalized, u]));
    const lookup = await this.enrollmentLookup(users.map((u) => u._id), context);

    return records
      .map((record) => this.personOf(userByEmail.get(record.emailNormalized) ?? null, record, lookup, context))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private async enrollmentLookup(userIds: ObjectId[], context: Context) {
    const enrollments = userIds.length
      ? await this.db.enrollments().find({ userId: { $in: userIds } }).sort({ enrolledAt: -1 }).toArray()
      : [];

    const batchIds = [...new Set(enrollments.map((e) => e.batchId.toHexString()))].map((id) => new ObjectId(id));
    const courseIds = [...new Set(enrollments.map((e) => e.courseId.toHexString()))].map((id) => new ObjectId(id));
    if (context.courseId) courseIds.push(new ObjectId(context.courseId));

    const [batches, courses]: [ClassBatch[], ClassCourse[]] = await Promise.all([
      batchIds.length ? this.db.batches().find({ _id: { $in: batchIds } }).toArray() : Promise.resolve([]),
      courseIds.length ? this.db.courses().find({ _id: { $in: courseIds } }).toArray() : Promise.resolve([]),
    ]);

    const byUser = new Map<string, ClassEnrollment[]>();
    for (const e of enrollments) {
      const key = e.userId.toHexString();
      byUser.set(key, [...(byUser.get(key) ?? []), e]);
    }

    return {
      byUser,
      batches: new Map<string, ClassBatch>(batches.map((b) => [b._id.toHexString(), b])),
      courses: new Map<string, ClassCourse>(courses.map((c) => [c._id.toHexString(), c])),
    };
  }

  private personOf(
    user: ClassUser | null,
    record: ClassStudentRecord | null,
    lookup: {
      byUser: Map<string, ClassEnrollment[]>;
      batches: Map<string, ClassBatch>;
      courses: Map<string, ClassCourse>;
    },
    context: Context,
  ): OutreachPerson {
    let enrollments = user ? lookup.byUser.get(user._id.toHexString()) ?? [] : [];

    // Inside a course / batch list, only that course's enrollments count.
    if (context.batchId) enrollments = enrollments.filter((e) => e.batchId.toHexString() === context.batchId);
    else if (context.courseId) enrollments = enrollments.filter((e) => e.courseId.toHexString() === context.courseId);

    const first = enrollments[0];
    const batches = enrollments.map((e) => lookup.batches.get(e.batchId.toHexString())).filter(Boolean) as ClassBatch[];
    const course = context.courseId
      ? lookup.courses.get(context.courseId)
      : first
        ? lookup.courses.get(first.courseId.toHexString())
        : undefined;

    const program = context.programKey ? programOf(context.programKey) : undefined;

    // Registration ID: the one for this program / batch program, else the latest.
    const programKey = context.programKey ?? batches.find((b) => b.programKey)?.programKey;
    const entries = record?.programs ?? [];
    const entry = (programKey && entries.find((p) => p.key === programKey)) || entries[entries.length - 1];

    return {
      id: user ? `u:${user._id.toHexString()}` : `r:${record!._id.toHexString()}`,
      source: user ? 'account' : 'registration',
      name: user?.fullName || record?.fullName || '',
      email: user?.email || record?.email || '',
      phone: localPhone(user?.phone || record?.phone),
      studentId: user?.studentId || record?.studentId || '',
      registrationId: entry?.registrationId || '',
      university: record?.university || '',
      department: record?.department || '',
      // In a program list the program is "the course".
      course: program?.title || course?.title || '',
      batch: program ? program.shortTitle : batches.map((b) => b.name).join(', '),
      status: first?.status,
    };
  }

  /* ====================================================== typed / pasted */

  /**
   * One person per line. A line can hold, in any order and separated by
   * comma / tab / semicolon / "|": name, email, phone, Student ID or
   * registration ID, university. A line with only emails / phones / IDs
   * separated by spaces becomes one person per item. Known people are
   * filled in from the LMS.
   */
  async resolve(text: string) {
    const lines = String(text || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 3000);

    type Draft = { name: string; email: string; phone: string; id: string; university: string; line: string };
    const drafts: Draft[] = [];
    const invalid: string[] = [];

    const isId = (token: string) => /^RU[\s-]?[A-Z0-9]+[\s-]?\d{3,}$/i.test(token.replace(/\s+/g, '-'));

    for (const line of lines) {
      const separated = /[,\t;|]/.test(line);
      const loose = line.split(/\s+/);

      // "a@x.com b@y.com 017..." -> one person each
      if (!separated && loose.length > 1 && loose.every((t) => EMAIL.test(t) || safePhone(t) || isId(t))) {
        for (const token of loose) drafts.push(this.draftOf([token], token, isId));
        continue;
      }

      const tokens = (separated ? line.split(/[,\t;|]/) : [line]).map((t) => t.trim()).filter(Boolean);
      const draft = this.draftOf(tokens, line, isId);

      if (!draft.email && !draft.phone && !draft.id) invalid.push(line);
      else drafts.push(draft);
    }

    // Fill from the LMS: accounts by email or Student ID, records by email or old ID.
    const emails = drafts.map((d) => d.email).filter(Boolean);
    const ids = drafts.map((d) => d.id).filter(Boolean);

    const [users, records] = await Promise.all([
      this.db
        .users()
        .find({
          $or: [
            { emailNormalized: { $in: emails } },
            { studentId: { $in: ids } },
            { legacyStudentIds: { $in: ids } },
          ],
        })
        .toArray(),
      this.db
        .students()
        .find({
          $or: [{ emailNormalized: { $in: emails } }, { studentId: { $in: ids } }, { aliases: { $in: ids } }],
        })
        .toArray(),
    ]);

    // Records found by ID also bring their accounts.
    const extraEmails = records.map((r) => r.emailNormalized).filter((e) => !users.some((u) => u.emailNormalized === e));
    if (extraEmails.length) {
      users.push(...(await this.db.users().find({ emailNormalized: { $in: extraEmails } }).toArray()));
    }

    const lookup = await this.enrollmentLookup(users.map((u) => u._id), {});
    const people: OutreachPerson[] = [];
    const seen = new Set<string>();

    drafts.forEach((draft, index) => {
      const record =
        records.find(
          (r) =>
            (draft.email && r.emailNormalized === draft.email) ||
            (draft.id && (r.studentId === draft.id || r.aliases?.includes(draft.id))),
        ) ?? null;
      const user =
        users.find(
          (u) =>
            (draft.email && u.emailNormalized === draft.email) ||
            (draft.id && (u.studentId === draft.id || u.legacyStudentIds?.includes(draft.id))) ||
            (record && u.emailNormalized === record.emailNormalized),
        ) ?? null;

      let person: OutreachPerson;

      if (user || record) {
        person = this.personOf(user, record, lookup, {});
        // What was typed wins over what is stored (except an empty value).
        if (draft.name) person.name = draft.name;
        if (draft.university) person.university = draft.university;
        if (draft.phone && !person.phone) person.phone = localPhone(draft.phone);
        if (draft.id && !person.studentId && !person.registrationId) person.registrationId = draft.id;
      } else if (draft.id && !draft.email && !draft.phone) {
        invalid.push(`${draft.line} (ID not found)`);
        return;
      } else {
        person = {
          id: `m:${index}`,
          source: 'manual',
          name: draft.name,
          email: draft.email,
          phone: draft.phone ? localPhone(draft.phone) : '',
          studentId: '',
          registrationId: draft.id,
          university: draft.university,
          department: '',
          course: '',
          batch: '',
        };
      }

      const key = person.source === 'manual' ? person.email || person.phone : person.id;
      if (seen.has(key)) return;
      seen.add(key);
      people.push(person);
    });

    return { people, invalid };
  }

  private draftOf(tokens: string[], line: string, isId: (t: string) => boolean) {
    const draft = { name: '', email: '', phone: '', id: '', university: '', line };
    const words: string[] = [];

    for (const raw of tokens) {
      const token = raw.replace(/^<|>$/g, '').trim();

      // "Name <email@x.com>"
      const angle = /^(.*)<([^>]+)>$/.exec(raw.trim());
      if (angle && EMAIL.test(angle[2].trim())) {
        draft.email ||= emailKey(angle[2]);
        if (angle[1].trim()) words.push(angle[1].trim().replace(/^"|"$/g, ''));
        continue;
      }

      if (!draft.email && EMAIL.test(token)) draft.email = emailKey(token);
      else if (!draft.phone && safePhone(token)) draft.phone = token;
      else if (!draft.id && isId(token)) draft.id = normalizeStudentId(token);
      else words.push(token);
    }

    draft.name = clip(words[0], 120);
    draft.university = clip(words[1], 160);
    return draft;
  }

  /* ============================================================= message */

  private message(dto: OutreachMessageDto) {
    const channel = dto.channel as OutreachChannel;

    const unknown = unknownVariables(dto.subject, dto.preheader, dto.body, dto.cta?.label, dto.cta?.url);
    if (unknown.length) {
      throw new BadRequestException(
        `Unknown variable: ${unknown.map((u) => `{{${u}}}`).join(', ')}. Use ${OUTREACH_VARIABLES.map((v) => `{{${v.key}}}`).join(', ')}.`,
      );
    }

    if (channel === 'sms') {
      const body = String(dto.body || '').replace(/\r\n/g, '\n').trim();
      if (!body) throw new BadRequestException('Write the message.');
      if (body.length > MAX_SMS_LENGTH) throw new BadRequestException(`An SMS can be at most ${MAX_SMS_LENGTH} characters.`);
      return { channel, body } as const;
    }

    const subject = clip(dto.subject, 200);
    if (!subject) throw new BadRequestException('Write the subject.');

    const body = cleanEmailHtml(dto.body);
    if (!hasText(body)) throw new BadRequestException('Write the email.');

    let cta: OutreachCta | undefined;
    if (dto.cta && (dto.cta.label?.trim() || dto.cta.url?.trim())) {
      const label = clip(dto.cta.label, 60);
      const url = clip(dto.cta.url, 500);
      if (!label || !/^(https?:\/\/|mailto:)/i.test(url)) {
        throw new BadRequestException('The button needs a label and a link starting with https://');
      }
      cta = { label, url };
    }

    return {
      channel,
      subject,
      preheader: clip(dto.preheader, 200) || undefined,
      body,
      cta,
    } as const;
  }

  private sampleFrom(person?: OutreachPersonDto): OutreachVars {
    if (!person) return sampleVars();
    return varsOf({
      name: clip(person.name, 120),
      email: clip(person.email, 160),
      phone: clip(person.phone, 30),
      studentId: clip(person.studentId, 40),
      registrationId: clip(person.registrationId, 40),
      university: clip(person.university, 160),
      department: clip(person.department, 120),
      course: clip(person.course, 160),
      batch: clip(person.batch, 80),
    });
  }

  preview(dto: PreviewOutreachDto) {
    const message = this.message(dto);
    const vars = this.sampleFrom(dto.sample);

    if (message.channel === 'sms') {
      const text = renderCampaignSms(message.body, vars);
      return { channel: 'sms', text, sms: smsInfo(text) };
    }

    const mail = renderCampaignEmail(message, vars);
    return { channel: 'email', subject: mail.subject, html: mail.html, text: mail.text };
  }

  async test(user: ClassSessionUser, dto: TestOutreachDto, ip: string) {
    throttle(`outreach-test:${user.id}`, 10, 10 * 60 * 1000);

    const message = this.message(dto);
    const vars = this.sampleFrom(dto.sample);

    if (message.channel === 'email') {
      const to = emailKey(dto.to || user.email);
      if (!EMAIL.test(to)) throw new BadRequestException('Enter a valid email address for the test.');

      const mail = renderCampaignEmail(message, vars);
      await this.delivery
        .sendEmail(to, { ...mail, subject: `[Test] ${mail.subject}` })
        .catch((error) => {
          throw new BadRequestException(`The test email could not be sent: ${error instanceof Error ? error.message : error}`);
        });

      await this.audit.record({ action: 'outreach.test', ...this.audit.actor(user), targetType: 'email', targetLabel: to, ip });
      return { ok: true, to };
    }

    const account = await this.db.users().findOne({ _id: new ObjectId(user.id) });
    const to = safePhone(dto.to || account?.phone);
    if (!to) throw new BadRequestException('Enter a valid Bangladesh mobile number for the test.');

    await this.delivery.sendSms(to, renderCampaignSms(message.body, vars), `ru-out-test-${Date.now()}`).catch((error) => {
      throw new BadRequestException(`The test SMS could not be sent: ${error instanceof Error ? error.message : error}`);
    });

    await this.audit.record({ action: 'outreach.test', ...this.audit.actor(user), targetType: 'sms', targetLabel: to, ip });
    return { ok: true, to: localPhone(to) };
  }

  /* ================================================================ send */

  // Everyone the message goes to, rebuilt from the LMS (never trusted from the page).
  private async peopleFor(recipients: OutreachRecipientsDto): Promise<OutreachPerson[]> {
    const context: Context = {
      courseId: oid(recipients.courseId)?.toHexString(),
      batchId: oid(recipients.batchId)?.toHexString(),
      programKey: recipients.programKey && programOf(recipients.programKey) ? recipients.programKey : undefined,
    };

    const ids = [...new Set(recipients.ids ?? [])];
    const userIds = ids.filter((id) => id.startsWith('u:')).map((id) => new ObjectId(id.slice(2)));
    const recordIds = ids.filter((id) => id.startsWith('r:')).map((id) => new ObjectId(id.slice(2)));

    const fromUsers = await this.peopleFromUsers(userIds, context);
    const records = recordIds.length ? await this.db.students().find({ _id: { $in: recordIds } }).toArray() : [];
    const fromRecords = await this.peopleFromRecords(records, context);

    const manual: OutreachPerson[] = (recipients.manual ?? []).map((p, index) => ({
      id: `m:${index}`,
      source: 'manual',
      name: clip(p.name, 120),
      email: emailKey(p.email),
      phone: clip(p.phone, 30),
      studentId: clip(p.studentId, 40),
      registrationId: clip(p.registrationId, 40),
      university: clip(p.university, 160),
      department: clip(p.department, 120),
      course: clip(p.course, 160),
      batch: clip(p.batch, 80),
    }));

    return [...fromUsers, ...fromRecords, ...manual];
  }

  async send(user: ClassSessionUser, dto: SendOutreachDto, ip: string) {
    throttle(`outreach-send:${user.id}`, 20, 10 * 60 * 1000);

    const message = this.message(dto);
    const people = await this.peopleFor(dto.recipients);

    if (!people.length) throw new BadRequestException('Choose at least one person.');

    const now = new Date();
    let sendAt = now;
    if (dto.sendAt) {
      sendAt = new Date(dto.sendAt);
      if (Number.isNaN(sendAt.getTime())) throw new BadRequestException('Invalid send time.');
      if (sendAt.getTime() < now.getTime() - 60_000) throw new BadRequestException('The send time is in the past.');
      if (sendAt.getTime() > now.getTime() + MAX_SCHEDULE_DAYS * 86400_000) {
        throw new BadRequestException(`Schedule at most ${MAX_SCHEDULE_DAYS} days ahead.`);
      }
      if (sendAt < now) sendAt = now;
    }

    const campaignId = new ObjectId();
    const rows: ClassOutreachDelivery[] = [];
    const seen = new Set<string>();

    for (const person of people) {
      const to = message.channel === 'email' ? (EMAIL.test(person.email) ? emailKey(person.email) : '') : safePhone(person.phone);

      if (to && seen.has(to)) continue;
      if (to) seen.add(to);

      rows.push({
        _id: new ObjectId(),
        campaignId,
        channel: message.channel,
        userId: person.id.startsWith('u:') ? new ObjectId(person.id.slice(2)) : undefined,
        to,
        vars: varsOf(person),
        status: to ? 'queued' : 'skipped',
        error: to ? undefined : message.channel === 'email' ? 'No valid email address' : 'No valid mobile number',
        notBefore: sendAt,
        attempts: 0,
        createdAt: now,
        updatedAt: now,
      });
    }

    const queued = rows.filter((r) => r.status === 'queued');
    if (!queued.length) {
      throw new BadRequestException(
        message.channel === 'email' ? 'None of the chosen people has a valid email address.' : 'None of the chosen people has a valid mobile number.',
      );
    }

    // A copy for the Admin (the first person's version), sent last.
    if (dto.copyToMe && message.channel === 'email' && EMAIL.test(user.email)) {
      rows.push({
        _id: new ObjectId(),
        campaignId,
        channel: 'email',
        to: emailKey(user.email),
        vars: queued[0].vars,
        status: 'queued',
        notBefore: new Date(sendAt.getTime() + 1000),
        attempts: 0,
        isCopy: true,
        createdAt: now,
        updatedAt: now,
      });
    }

    const scheduled = sendAt.getTime() > now.getTime() + 30_000;
    const sms = message.channel === 'sms' ? smsInfo(message.body) : null;

    const campaign: ClassOutreachCampaign = {
      _id: campaignId,
      channel: message.channel,
      ...(message.channel === 'email'
        ? { subject: message.subject, preheader: message.preheader, cta: message.cta }
        : { smsParts: sms!.parts }),
      body: message.body,
      audienceLabel: clip(dto.audienceLabel, 200) || 'Chosen people',
      status: scheduled ? 'scheduled' : 'sending',
      sendAt,
      total: rows.length,
      sent: 0,
      failed: 0,
      skipped: rows.filter((r) => r.status === 'skipped').length,
      cancelled: 0,
      createdById: user.id,
      createdByName: user.fullName,
      createdAt: now,
      updatedAt: now,
    };

    // Drop undefined keys (cleaner documents).
    for (const key of Object.keys(campaign) as (keyof ClassOutreachCampaign)[]) {
      if (campaign[key] === undefined) delete campaign[key];
    }

    await this.db.outreachCampaigns().insertOne(campaign);
    for (let i = 0; i < rows.length; i += 1000) {
      await this.db.outreachDeliveries().insertMany(rows.slice(i, i + 1000));
    }

    await this.audit.record({
      action: 'outreach.send',
      ...this.audit.actor(user),
      targetType: message.channel,
      targetId: campaignId.toHexString(),
      targetLabel: message.channel === 'email' ? message.subject : message.body.slice(0, 80),
      meta: { people: queued.length, skipped: campaign.skipped, audience: campaign.audienceLabel, scheduled },
      ip,
    });

    return this.view(campaign);
  }

  /* ============================================================= history */

  private view(c: ClassOutreachCampaign) {
    return {
      id: c._id.toHexString(),
      channel: c.channel,
      subject: c.subject ?? null,
      preheader: c.preheader ?? null,
      cta: c.cta ?? null,
      body: c.body,
      audienceLabel: c.audienceLabel,
      status: c.status,
      sendAt: c.sendAt,
      total: c.total,
      sent: c.sent,
      failed: c.failed,
      skipped: c.skipped,
      cancelled: c.cancelled,
      pending: Math.max(0, c.total - c.sent - c.failed - c.skipped - c.cancelled),
      smsParts: c.smsParts ?? null,
      createdByName: c.createdByName,
      createdAt: c.createdAt,
      finishedAt: c.finishedAt ?? null,
    };
  }

  async campaigns(query: { channel?: string; search?: string; page?: string }) {
    const filter: Record<string, unknown> = {};
    if (query.channel === 'email' || query.channel === 'sms') filter.channel = query.channel;

    const search = clip(query.search, 80);
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ subject: regex }, { body: regex }, { audienceLabel: regex }, { createdByName: regex }];
    }

    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = 20;

    const [rows, total, totals] = await Promise.all([
      this.db.outreachCampaigns().find(filter).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).toArray(),
      this.db.outreachCampaigns().countDocuments(filter),
      this.db
        .outreachCampaigns()
        .aggregate<{ _id: string; campaigns: number; sent: number; failed: number }>([
          { $group: { _id: '$channel', campaigns: { $sum: 1 }, sent: { $sum: '$sent' }, failed: { $sum: '$failed' } } },
        ])
        .toArray(),
    ]);

    const stat = (channel: string) => {
      const row = totals.find((t) => t._id === channel);
      return { campaigns: row?.campaigns ?? 0, sent: row?.sent ?? 0, failed: row?.failed ?? 0 };
    };

    return {
      page,
      pageSize,
      total,
      rows: rows.map((c) => this.view(c)),
      stats: { email: stat('email'), sms: stat('sms') },
    };
  }

  private async findCampaign(id: string) {
    const _id = oid(id);
    const campaign = _id ? await this.db.outreachCampaigns().findOne({ _id }) : null;
    if (!campaign) throw new NotFoundException('Message not found');
    return campaign;
  }

  async campaign(id: string) {
    const campaign = await this.findCampaign(id);
    const fresh = (await this.delivery.refresh(campaign._id)) ?? campaign;

    const rows = await this.db
      .outreachDeliveries()
      .find({ campaignId: campaign._id })
      .sort({ isCopy: 1, createdAt: 1, _id: 1 })
      .limit(6000)
      .toArray();

    return {
      ...this.view(fresh as ClassOutreachCampaign),
      deliveries: rows.map((r) => ({
        id: r._id.toHexString(),
        name: r.vars.name,
        studentId: r.vars.student_id,
        registrationId: r.vars.registration_id,
        university: r.vars.university,
        to: r.channel === 'sms' && r.to ? localPhone(r.to) : r.to,
        status: r.status,
        error: r.error ?? null,
        sentAt: r.sentAt ?? null,
        isCopy: Boolean(r.isCopy),
      })),
    };
  }

  async retry(user: ClassSessionUser, id: string, ip: string) {
    const campaign = await this.findCampaign(id);
    const now = new Date();

    const result = await this.db
      .outreachDeliveries()
      .updateMany(
        { campaignId: campaign._id, status: 'failed' },
        { $set: { status: 'queued', notBefore: now, updatedAt: now }, $unset: { error: '' } },
      );

    if (!result.modifiedCount) throw new BadRequestException('Nothing failed in this message.');

    await this.db
      .outreachCampaigns()
      .updateOne({ _id: campaign._id }, { $set: { status: 'sending', updatedAt: now }, $unset: { finishedAt: '' } });
    await this.delivery.refresh(campaign._id);

    await this.audit.record({
      action: 'outreach.retry',
      ...this.audit.actor(user),
      targetType: campaign.channel,
      targetId: id,
      targetLabel: campaign.subject || campaign.body.slice(0, 80),
      meta: { people: result.modifiedCount },
      ip,
    });

    return this.campaign(id);
  }

  async cancel(user: ClassSessionUser, id: string, ip: string) {
    const campaign = await this.findCampaign(id);

    const result = await this.db
      .outreachDeliveries()
      .updateMany(
        { campaignId: campaign._id, status: 'queued' },
        { $set: { status: 'cancelled', error: 'Cancelled', updatedAt: new Date() } },
      );

    if (!result.modifiedCount) throw new BadRequestException('Nothing is waiting to be sent.');

    await this.db
      .outreachCampaigns()
      .updateOne({ _id: campaign._id }, { $set: { status: 'cancelled', updatedAt: new Date() } });
    await this.delivery.refresh(campaign._id);

    await this.audit.record({
      action: 'outreach.cancel',
      ...this.audit.actor(user),
      targetType: campaign.channel,
      targetId: id,
      targetLabel: campaign.subject || campaign.body.slice(0, 80),
      meta: { people: result.modifiedCount },
      ip,
    });

    return this.campaign(id);
  }

  /* =========================================================== templates */

  private templateView(t: ClassOutreachTemplate) {
    return {
      id: t._id.toHexString(),
      name: t.name,
      channel: t.channel,
      subject: t.subject ?? null,
      preheader: t.preheader ?? null,
      cta: t.cta ?? null,
      body: t.body,
      variables: usedVariables(t.subject, t.body),
      createdByName: t.createdByName,
      updatedAt: t.updatedAt,
    };
  }

  async templates() {
    const rows = await this.db.outreachTemplates().find({}).sort({ updatedAt: -1 }).limit(300).toArray();
    return rows.map((t) => this.templateView(t));
  }

  async saveTemplate(user: ClassSessionUser, dto: SaveOutreachTemplateDto, ip: string, id?: string) {
    const message = this.message(dto);
    const name = clip(dto.name, 80);
    const now = new Date();

    const fields = {
      name,
      channel: message.channel,
      body: message.body,
      ...(message.channel === 'email' ? { subject: message.subject, preheader: message.preheader, cta: message.cta } : {}),
      updatedAt: now,
    };

    let template: ClassOutreachTemplate;

    if (id) {
      const _id = oid(id);
      const old = _id ? await this.db.outreachTemplates().findOne({ _id }) : null;
      if (!old) throw new NotFoundException('Template not found');

      const unset: Record<string, ''> = {};
      for (const key of ['subject', 'preheader', 'cta'] as const) {
        if ((fields as Record<string, unknown>)[key] === undefined) unset[key] = '';
      }
      const set = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));

      await this.db.outreachTemplates().updateOne({ _id: old._id }, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) });
      template = { ...old, ...set } as ClassOutreachTemplate;
      for (const key of Object.keys(unset)) delete (template as unknown as Record<string, unknown>)[key];
    } else {
      template = {
        _id: new ObjectId(),
        ...(Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)) as typeof fields),
        createdById: user.id,
        createdByName: user.fullName,
        createdAt: now,
      } as ClassOutreachTemplate;
      await this.db.outreachTemplates().insertOne(template);
    }

    await this.audit.record({
      action: id ? 'outreach.template_update' : 'outreach.template_create',
      ...this.audit.actor(user),
      targetType: 'template',
      targetId: template._id.toHexString(),
      targetLabel: name,
      ip,
    });

    return this.templateView(template);
  }

  async removeTemplate(user: ClassSessionUser, id: string, ip: string) {
    const _id = oid(id);
    const old = _id ? await this.db.outreachTemplates().findOne({ _id }) : null;
    if (!old) throw new NotFoundException('Template not found');

    await this.db.outreachTemplates().deleteOne({ _id: old._id });
    await this.audit.record({
      action: 'outreach.template_delete',
      ...this.audit.actor(user),
      targetType: 'template',
      targetId: id,
      targetLabel: old.name,
      ip,
    });

    return { ok: true };
  }
}
