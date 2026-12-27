// backend/src/class/database/class-database.service.ts

import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Collection } from 'mongodb';
import * as bcrypt from 'bcrypt';

import { Batch01DatabaseService } from '../../course/batch-01/database/batch-01-database.service';
import type { ClassFinanceEntry } from '../types/class-finance.types';
import type {
  ClassOutreachCampaign,
  ClassOutreachDelivery,
  ClassOutreachTemplate,
} from '../types/class-outreach.types';
import { CLASS_COLLECTIONS } from '../config/class.constants';
import {
  ClassAuditLog,
  ClassOtp,
  ClassPasswordReset,
  ClassUser,
} from '../types/class.types';
import {
  ClassBatch,
  ClassCourse,
  ClassEnrollment,
  ClassModuleDoc,
  ClassResource,
  ClassSessionDoc,
} from '../types/class-academic.types';
import {
  ClassAssignment,
  ClassExam,
  ClassExamAttempt,
  ClassAssignmentDraft,
  ClassSubmission,
} from '../types/class-assess.types';
import { ClassAttendance, ClassNotice } from '../types/class-engage.types';
import { ClassCertificate } from '../types/class-certificate.types';
import { ClassFile } from '../types/class-file.types';
import { ClassChatImage, ClassChatMessage, ClassChatThread } from '../types/class-chat.types';
import { ClassAvatar } from '../types/class-avatar.types';
import { ClassLoginSession } from '../types/class-login-session.types';
import {
  ClassCounter,
  ClassStudentRecord,
} from '../types/class-student-registry.types';
import {
  ClassForumPost,
  ClassForumThread,
  ClassNoticeDelivery,
  ClassNotificationState,
} from '../types/class-community.types';
import type { ClassEmailRequest } from '../types/class-email-request.types';

/**
 * Reuses the shared MongoDB connection of Batch-01 (no second client) and
 * owns the new class_* collections: indexes and the first Super Admin.
 */
@Injectable()
export class ClassDatabaseService implements OnModuleInit {
  private readonly logger = new Logger(ClassDatabaseService.name);

  constructor(private readonly batchDb: Batch01DatabaseService) {}

  async onModuleInit(): Promise<void> {
    await this.batchDb.ready();

    try {
      await this.ensureIndexes();
      await this.seedSuperAdmin();
    } catch (error) {
      this.logger.error(
        `Class setup failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  users(): Collection<ClassUser> {
    return this.batchDb
      .getDb()
      .collection<ClassUser>(CLASS_COLLECTIONS.users);
  }

  otps(): Collection<ClassOtp> {
    return this.batchDb
      .getDb()
      .collection<ClassOtp>(CLASS_COLLECTIONS.otps);
  }

  passwordResets(): Collection<ClassPasswordReset> {
    return this.batchDb
      .getDb()
      .collection<ClassPasswordReset>(CLASS_COLLECTIONS.passwordResets);
  }

  auditLogs(): Collection<ClassAuditLog> {
    return this.batchDb
      .getDb()
      .collection<ClassAuditLog>(CLASS_COLLECTIONS.auditLogs);
  }

  courses(): Collection<ClassCourse> {
    return this.batchDb
      .getDb()
      .collection<ClassCourse>(CLASS_COLLECTIONS.courses);
  }

  batches(): Collection<ClassBatch> {
    return this.batchDb
      .getDb()
      .collection<ClassBatch>(CLASS_COLLECTIONS.batches);
  }

  modules(): Collection<ClassModuleDoc> {
    return this.batchDb
      .getDb()
      .collection<ClassModuleDoc>(CLASS_COLLECTIONS.modules);
  }

  sessions(): Collection<ClassSessionDoc> {
    return this.batchDb
      .getDb()
      .collection<ClassSessionDoc>(CLASS_COLLECTIONS.sessions);
  }

  enrollments(): Collection<ClassEnrollment> {
    return this.batchDb
      .getDb()
      .collection<ClassEnrollment>(CLASS_COLLECTIONS.enrollments);
  }

  financeEntries(): Collection<ClassFinanceEntry> {
    return this.batchDb
      .getDb()
      .collection<ClassFinanceEntry>(CLASS_COLLECTIONS.financeEntries);
  }

  outreachCampaigns(): Collection<ClassOutreachCampaign> {
    return this.batchDb
      .getDb()
      .collection<ClassOutreachCampaign>(CLASS_COLLECTIONS.outreachCampaigns);
  }

  outreachDeliveries(): Collection<ClassOutreachDelivery> {
    return this.batchDb
      .getDb()
      .collection<ClassOutreachDelivery>(CLASS_COLLECTIONS.outreachDeliveries);
  }

  emailRequests(): Collection<ClassEmailRequest> {
    return this.batchDb.getDb().collection<ClassEmailRequest>(CLASS_COLLECTIONS.emailRequests);
  }

  outreachTemplates(): Collection<ClassOutreachTemplate> {
    return this.batchDb
      .getDb()
      .collection<ClassOutreachTemplate>(CLASS_COLLECTIONS.outreachTemplates);
  }

  resources(): Collection<ClassResource> {
    return this.batchDb
      .getDb()
      .collection<ClassResource>(CLASS_COLLECTIONS.resources);
  }

  exams(): Collection<ClassExam> {
    return this.batchDb.getDb().collection<ClassExam>(CLASS_COLLECTIONS.exams);
  }

  examAttempts(): Collection<ClassExamAttempt> {
    return this.batchDb
      .getDb()
      .collection<ClassExamAttempt>(CLASS_COLLECTIONS.examAttempts);
  }

  attendance(): Collection<ClassAttendance> {
    return this.batchDb
      .getDb()
      .collection<ClassAttendance>(CLASS_COLLECTIONS.attendance);
  }

  notices(): Collection<ClassNotice> {
    return this.batchDb.getDb().collection<ClassNotice>(CLASS_COLLECTIONS.notices);
  }

  certificates(): Collection<ClassCertificate> {
    return this.batchDb
      .getDb()
      .collection<ClassCertificate>(CLASS_COLLECTIONS.certificates);
  }

  forumThreads(): Collection<ClassForumThread> {
    return this.batchDb
      .getDb()
      .collection<ClassForumThread>(CLASS_COLLECTIONS.forumThreads);
  }

  forumPosts(): Collection<ClassForumPost> {
    return this.batchDb
      .getDb()
      .collection<ClassForumPost>(CLASS_COLLECTIONS.forumPosts);
  }

  noticeDeliveries(): Collection<ClassNoticeDelivery> {
    return this.batchDb
      .getDb()
      .collection<ClassNoticeDelivery>(CLASS_COLLECTIONS.noticeDeliveries);
  }

  notificationState(): Collection<ClassNotificationState> {
    return this.batchDb
      .getDb()
      .collection<ClassNotificationState>(CLASS_COLLECTIONS.notificationState);
  }

  students(): Collection<ClassStudentRecord> {
    return this.batchDb
      .getDb()
      .collection<ClassStudentRecord>(CLASS_COLLECTIONS.students);
  }

  counters(): Collection<ClassCounter> {
    return this.batchDb
      .getDb()
      .collection<ClassCounter>(CLASS_COLLECTIONS.counters);
  }

  assignments(): Collection<ClassAssignment> {
    return this.batchDb
      .getDb()
      .collection<ClassAssignment>(CLASS_COLLECTIONS.assignments);
  }

  files(): Collection<ClassFile> {
    return this.batchDb.getDb().collection<ClassFile>(CLASS_COLLECTIONS.files);
  }

  loginSessions(): Collection<ClassLoginSession> {
    return this.batchDb
      .getDb()
      .collection<ClassLoginSession>(CLASS_COLLECTIONS.loginSessions);
  }

  chatThreads(): Collection<ClassChatThread> {
    return this.batchDb
      .getDb()
      .collection<ClassChatThread>(CLASS_COLLECTIONS.chatThreads);
  }

  chatImages(): Collection<ClassChatImage> {
    return this.batchDb
      .getDb()
      .collection<ClassChatImage>(CLASS_COLLECTIONS.chatImages);
  }

  // A stream of changes in the whole class database (needs a replica set).
  watchChanges(pipeline: Record<string, unknown>[]) {
    return this.batchDb.getDb().watch(pipeline);
  }

  avatars(): Collection<ClassAvatar> {
    return this.batchDb
      .getDb()
      .collection<ClassAvatar>(CLASS_COLLECTIONS.avatars);
  }

  chatMessages(): Collection<ClassChatMessage> {
    return this.batchDb
      .getDb()
      .collection<ClassChatMessage>(CLASS_COLLECTIONS.chatMessages);
  }

  assignmentDrafts(): Collection<ClassAssignmentDraft> {
    return this.batchDb
      .getDb()
      .collection<ClassAssignmentDraft>(CLASS_COLLECTIONS.assignmentDrafts);
  }

  submissions(): Collection<ClassSubmission> {
    return this.batchDb
      .getDb()
      .collection<ClassSubmission>(CLASS_COLLECTIONS.submissions);
  }

  // Backup reads (and the restore command writes) every LMS collection by
  // name. Only the LMS's own collections are reachable this way.
  rawCollection(name: string): Collection<any> {
    if (!(Object.values(CLASS_COLLECTIONS) as string[]).includes(name)) {
      throw new Error(`Unknown LMS collection: ${name}`);
    }

    return this.batchDb.getDb().collection(name);
  }

  // Confirmed Batch-01 enrollments are the source of Student IDs.
  batchRegistrations(): Collection<any> {
    return this.batchDb.getDb().collection('batch_01_registrations');
  }

  // Confirmed Batch-02 enrollments (program rfc-2026-b02).
  batch02Registrations(): Collection<any> {
    return this.batchDb.getDb().collection('batch_02_registrations');
  }

  // Confirmed Undergraduate Study in the USA seats (program workshop-02).
  usaUndergradRegistrations(): Collection<any> {
    return this.batchDb.getDb().collection('usa_undergrad_registrations');
  }

  private async ensureIndexes(): Promise<void> {
    const users = this.users();

    await this.financeEntries().createIndex({ kind: 1, date: -1 }, { name: 'finance_kind_date' });

    await this.outreachCampaigns().createIndex({ createdAt: -1 }, { name: 'outreach_created' });
    await this.outreachCampaigns().createIndex({ status: 1, sendAt: 1 }, { name: 'outreach_status_send' });
    await this.outreachDeliveries().createIndex(
      { channel: 1, status: 1, notBefore: 1, createdAt: 1 },
      { name: 'outreach_queue' },
    );
    await this.outreachDeliveries().createIndex({ campaignId: 1, status: 1 }, { name: 'outreach_campaign' });
    await this.outreachDeliveries().createIndex({ status: 1, startedAt: 1 }, { name: 'outreach_stuck' });
    await this.outreachTemplates().createIndex({ updatedAt: -1 }, { name: 'outreach_template_updated' });

    await this.emailRequests().createIndex({ status: 1, createdAt: -1 }, { name: 'email_request_status' });
    await this.emailRequests().createIndex({ userId: 1, createdAt: -1 }, { name: 'email_request_user' });

    await users.createIndex(
      { emailNormalized: 1 },
      { unique: true, name: 'uniq_class_email' },
    );

    // One account per Student ID.
    await users.createIndex(
      { studentId: 1 },
      {
        unique: true,
        partialFilterExpression: { studentId: { $type: 'string' } },
        name: 'uniq_class_student_id',
      },
    );

    await users.createIndex({ role: 1, status: 1 });

    const otps = this.otps();

    await otps.createIndex(
      { studentId: 1 },
      { unique: true, name: 'uniq_class_otp_student' },
    );

    // MongoDB removes expired codes automatically.
    await otps.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'ttl_class_otp' },
    );

    const resets = this.passwordResets();

    await resets.createIndex(
      { userId: 1 },
      { unique: true, name: 'uniq_class_reset_user' },
    );

    await resets.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'ttl_class_reset' },
    );

    const audit = this.auditLogs();

    await audit.createIndex({ createdAt: -1 });
    await audit.createIndex({ action: 1, createdAt: -1 });
    await audit.createIndex({ actorId: 1, createdAt: -1 });

    // Academic structure.
    await this.courses().createIndex(
      { slug: 1 },
      { unique: true, name: 'uniq_class_course_slug' },
    );

    await this.batches().createIndex(
      { code: 1 },
      { unique: true, name: 'uniq_class_batch_code' },
    );
    await this.batches().createIndex({ courseId: 1, createdAt: -1 });

    await this.modules().createIndex({ courseId: 1, order: 1 });

    await this.sessions().createIndex({ batchId: 1, moduleId: 1, order: 1 });
    await this.sessions().createIndex({ teacherIds: 1 });

    const enrollments = this.enrollments();

    // A student can be in a batch only once.
    await enrollments.createIndex(
      { batchId: 1, userId: 1 },
      { unique: true, name: 'uniq_class_enrollment' },
    );
    await enrollments.createIndex({ userId: 1, status: 1 });
    await enrollments.createIndex({ courseId: 1, status: 1 });

    await this.resources().createIndex({ batchId: 1, createdAt: -1 });
    await this.resources().createIndex({ sessionId: 1 });

    // Exams and assignments.
    await this.exams().createIndex({ batchId: 1, createdAt: -1 });

    // One attempt per student per exam.
    await this.examAttempts().createIndex(
      { examId: 1, userId: 1 },
      { unique: true, name: 'uniq_class_exam_attempt' },
    );
    await this.examAttempts().createIndex({ userId: 1, batchId: 1 });
    await this.examAttempts().createIndex({ submittedAt: 1, deadlineAt: 1 });

    await this.assignments().createIndex({ batchId: 1, dueAt: 1 });

    // Uploaded files: per owner (quota), per reference and the orphan sweep.
    await this.files().createIndex({ ownerId: 1, createdAt: -1 });
    await this.files().createIndex({ refType: 1, refId: 1 });
    await this.files().createIndex({ refType: 1, createdAt: 1 });

    // One submission per student per assignment (it can be re-submitted).
    await this.submissions().createIndex(
      { assignmentId: 1, userId: 1 },
      { unique: true, name: 'uniq_class_submission' },
    );
    await this.submissions().createIndex({ userId: 1, batchId: 1 });

    // One draft per student per assignment.
    await this.assignmentDrafts().createIndex(
      { assignmentId: 1, userId: 1 },
      { unique: true, name: 'uniq_class_assignment_draft' },
    );

    // One attendance record per student per class (it can be corrected).
    await this.attendance().createIndex(
      { sessionId: 1, userId: 1 },
      { unique: true, name: 'uniq_class_attendance' },
    );
    await this.attendance().createIndex({ batchId: 1, userId: 1 });

    await this.notices().createIndex({ batchId: 1, status: 1, createdAt: -1 });

    // Certificates: the public ID is unique, and a student can hold only one
    // ISSUED certificate per batch. A revoked one does not block a new one
    // (for example after a wrong name), so the history stays.
    const certificates = this.certificates();

    await certificates.createIndex(
      { certificateId: 1 },
      { unique: true, name: 'uniq_class_certificate_id' },
    );
    await certificates.createIndex(
      { batchId: 1, userId: 1 },
      {
        unique: true,
        partialFilterExpression: { status: 'issued' },
        name: 'uniq_class_certificate_student',
      },
    );
    await certificates.createIndex({ userId: 1, status: 1, createdAt: -1 });
    await certificates.createIndex({ status: 1, emailStatus: 1, smsStatus: 1 });

    // Forum.
    await this.forumThreads().createIndex({ batchId: 1, pinned: -1, lastPostAt: -1 });
    await this.forumThreads().createIndex({ authorId: 1, createdAt: -1 });
    await this.forumPosts().createIndex({ threadId: 1, createdAt: 1 });
    await this.forumPosts().createIndex({ batchId: 1, createdAt: -1 });
    await this.forumPosts().createIndex({ authorId: 1, createdAt: -1 });

    // Notice email / SMS: one row per notice, student and channel. The unique
    // index is what stops the same notice reaching the same student twice.
    const deliveries = this.noticeDeliveries();

    await deliveries.createIndex(
      { noticeId: 1, userId: 1, channel: 1 },
      { unique: true, name: 'uniq_class_notice_delivery' },
    );
    await deliveries.createIndex({ status: 1, createdAt: 1 });

    // Login sessions (devices). MongoDB removes expired ones by itself.
    await this.loginSessions().createIndex({ userId: 1, lastSeenAt: -1 });
    await this.loginSessions().createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'ttl_class_login_session' },
    );

    // Private messages: one thread per pair of people.
    await this.chatThreads().createIndex(
      { key: 1 },
      { unique: true, name: 'uniq_class_chat_thread' },
    );
    await this.chatThreads().createIndex({ participants: 1, lastMessageAt: -1 });
    await this.chatMessages().createIndex(
      { threadId: 1, seq: 1 },
      { unique: true, name: 'uniq_class_chat_message' },
    );

    await this.chatImages().createIndex({ threadId: 1, createdAt: 1 });

    // One uploaded profile picture per user.
    await this.avatars().createIndex(
      { userId: 1 },
      { unique: true, name: 'uniq_class_avatar_user' },
    );

    // One "last seen" time per user for the notification bell.
    await this.notificationState().createIndex(
      { userId: 1 },
      { unique: true, name: 'uniq_class_notification_state' },
    );

    // Student registry: one unified Student ID per email; old registration
    // IDs are kept in `aliases` so they keep working.
    await this.students().createIndex(
      { studentId: 1 },
      { unique: true, name: 'uniq_class_student_registry_id' },
    );
    await this.students().createIndex(
      { emailNormalized: 1 },
      { unique: true, name: 'uniq_class_student_registry_email' },
    );
    await this.students().createIndex({ aliases: 1 });

    // Users can also be found by an older ID.
    await this.users().createIndex({ legacyStudentIds: 1 });

    // Batches linked to a program (auto-enroll by registration).
    await this.batches().createIndex({ programKey: 1 });
  }

  // Creates the first Super Admin from .env, only when none exists yet.
  private async seedSuperAdmin(): Promise<void> {
    const email = process.env.CLASS_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.CLASS_SUPER_ADMIN_PASSWORD;

    if (!email || !password) return;

    const users = this.users();

    if (await users.findOne({ role: 'super_admin' })) return;

    if (password.length < 10) {
      this.logger.error(
        'CLASS_SUPER_ADMIN_PASSWORD must be at least 10 characters',
      );
      return;
    }

    const now = new Date();

    await users.insertOne({
      role: 'super_admin',
      fullName: process.env.CLASS_SUPER_ADMIN_NAME?.trim() || 'Super Admin',
      email,
      emailNormalized: email,
      passwordHash: await bcrypt.hash(password, 12),
      status: 'active',
      tokenVersion: 0,
      failedLogins: 0,
      createdBy: 'seed',
      createdAt: now,
      updatedAt: now,
    } as ClassUser);

    this.logger.log(`First Super Admin created: ${email}`);
  }
}