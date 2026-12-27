// backend/src/class/services/class-files.service.ts
//
// Secure file upload for the LMS.
//
//  - The type is decided from the bytes of the file (see class-file-helpers),
//    never from the name or the browser's mime type.
//  - Files are stored outside any public folder under a random name; the
//    name a user typed is only text in the database.
//  - A file can be read only through GET /class/files/:id, which checks who
//    may see it (owner, teachers of the batch, enrolled students for the
//    files meant for them).
//  - Size limits per purpose, a storage quota per user and a rate limit.
//  - A file nobody attached to anything is removed after a day.

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { createReadStream, promises as fs } from 'fs';
import { ObjectId } from 'mongodb';
import * as path from 'path';

import { ClassDatabaseService } from '../database/class-database.service';
import {
  ClassFile,
  ClassFileInfo,
  FilePurpose,
  FileRefType,
} from '../types/class-file.types';
import { ClassSessionUser } from '../types/class.types';
import { ownsAssignment } from '../utils/class-assignment-sections';
import { resourceAccess, studentMaySee } from '../utils/class-resource-access';
import { toObjectId } from '../utils/class-academic-helpers';
import {
  FILE_PURPOSES,
  FINANCE_FILE_SCOPE,
  ORPHAN_AFTER_MS,
  QUOTA_STAFF_BYTES,
  QUOTA_STUDENT_BYTES,
  UPLOAD_RATE,
  detectFile,
  fixUploadName,
  safeFileName,
  toFileInfo,
} from '../utils/class-file-helpers';
import { throttle } from '../utils/rate-limit';
import { ClassAuditService } from './class-audit.service';
import { ClassBatchAccessService } from './class-batch-access.service';

export interface UploadInput {
  purpose: FilePurpose;
  batchId?: string;
  examId?: string;
  assignmentId?: string;
}

export interface IncomingFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

// What a file must match to be attached somewhere.
export interface FileExpect {
  purpose: FilePurpose;
  batchId: ObjectId;
  ownerId?: string;
  examId?: ObjectId;
  assignmentId?: ObjectId;
}

const KEY_PATTERN = /^\d{6}\/[a-f0-9]{32}$/;
const SWEEP_EVERY_MS = 60 * 60 * 1000;

@Injectable()
export class ClassFilesService {
  private readonly logger = new Logger(ClassFilesService.name);
  private lastSweep = 0;

  constructor(
    private readonly db: ClassDatabaseService,
    private readonly audit: ClassAuditService,
    private readonly access: ClassBatchAccessService,
  ) {}

  /* ---------------------------------------------------------- storage */

  uploadRoot(): string {
    return path.resolve(
      process.env.CLASS_UPLOAD_DIR || path.join(process.cwd(), 'storage', 'class-uploads'),
    );
  }

  // Only keys made by this service can become a path.
  private pathOf(storageKey: string): string {
    if (!KEY_PATTERN.test(storageKey)) {
      throw new NotFoundException('File not found');
    }

    return path.join(this.uploadRoot(), storageKey);
  }

  private async unlinkQuiet(storageKey: string) {
    try {
      await fs.unlink(this.pathOf(storageKey));
    } catch (error: any) {
      if (error?.code !== 'ENOENT') {
        this.logger.warn(`Could not delete ${storageKey}: ${error?.message ?? error}`);
      }
    }
  }

  /* ------------------------------------------------------ permissions */

  private mayPermission(user: ClassSessionUser, keys: string[]) {
    return (
      user.role === 'super_admin' || keys.some((key) => user.permissions.includes(key))
    );
  }

  private isStaff(user: ClassSessionUser) {
    return ['super_admin', 'admin', 'teacher'].includes(user.role);
  }

  private async manageable(user: ClassSessionUser, batchId: ObjectId) {
    try {
      await this.access.manageableBatch(user, batchId.toHexString());

      return true;
    } catch {
      return false;
    }
  }

  /* ----------------------------------------------------------- upload */

  // Who may upload this purpose, and for which batch.
  private async uploadScope(user: ClassSessionUser, input: UploadInput) {
    const { purpose } = input;

    // Invoices of Investment & Earning: Admins with finance.manage.
    if (purpose === 'finance_invoice') {
      if ((user.role !== 'admin' && user.role !== 'super_admin') || !this.mayPermission(user, ['finance.manage'])) {
        throw new ForbiddenException('You do not have permission to upload invoices.');
      }

      return { batchId: FINANCE_FILE_SCOPE } as Partial<ClassFile> & { batchId: ObjectId };
    }

    if (
      purpose === 'resource' ||
      purpose === 'resource_instruction' ||
      purpose === 'exam_question_image' ||
      purpose === 'assignment_instruction'
    ) {
      const permission =
        purpose === 'exam_question_image'
          ? 'exams.manage'
          : purpose === 'assignment_instruction'
            ? 'assignments.manage'
            : 'resources.manage';

      // Notes for teachers are written by Admin / Super Admin only.
      if (purpose === 'resource_instruction' && user.role !== 'admin' && user.role !== 'super_admin') {
        throw new ForbiddenException('Only an Admin or Super Admin can add teacher instructions.');
      }

      if (!this.isStaff(user) || !this.mayPermission(user, [permission])) {
        throw new ForbiddenException('You do not have permission to upload this file.');
      }

      if (!input.batchId) throw new BadRequestException('Select a batch first.');

      const batch = await this.access.manageableBatch(user, input.batchId);

      return { batchId: batch._id } as Partial<ClassFile> & { batchId: ObjectId };
    }

    if (user.role !== 'student') {
      throw new ForbiddenException('Only students can upload this file.');
    }

    if (purpose === 'exam_answer') {
      if (!input.examId) throw new BadRequestException('The exam is missing.');

      const exam = await this.db
        .exams()
        .findOne({ _id: toObjectId(input.examId, 'Exam'), status: 'published' });

      if (!exam) throw new NotFoundException('Exam not found');

      await this.access.studentEnrollment(user, exam.batchId, ['active']);

      // Only while the student is writing the exam.
      const attempt = await this.db
        .examAttempts()
        .findOne({ examId: exam._id, userId: new ObjectId(user.id) });

      if (!attempt || attempt.submittedAt || Date.now() > attempt.deadlineAt.getTime() + 5000) {
        throw new ForbiddenException('You can add files only while the exam is running.');
      }

      return { batchId: exam.batchId, examId: exam._id };
    }

    // assignment_submission
    if (!input.assignmentId) throw new BadRequestException('The assignment is missing.');

    const assignment = await this.db
      .assignments()
      .findOne({ _id: toObjectId(input.assignmentId, 'Assignment'), status: 'published' });

    if (!assignment) throw new NotFoundException('Assignment not found');

    await this.access.studentEnrollment(user, assignment.batchId, ['active']);

    return { batchId: assignment.batchId, assignmentId: assignment._id };
  }

  private async usedBytes(ownerId: string) {
    const rows = await this.db
      .files()
      .find({ ownerId }, { projection: { size: 1 } })
      .toArray();

    return rows.reduce((sum, row) => sum + (row.size || 0), 0);
  }

  async upload(
    user: ClassSessionUser,
    input: UploadInput,
    file: IncomingFile | undefined,
    ip: string,
  ): Promise<{ file: ClassFileInfo }> {
    throttle(`class-upload:${user.id}`, UPLOAD_RATE.limit, UPLOAD_RATE.windowMs);

    if (!file || !file.buffer) throw new BadRequestException('Choose a file to upload.');

    const scope = await this.uploadScope(user, input);

    const typedName = fixUploadName(file.originalname);
    const detected = detectFile(typedName, file.buffer, input.purpose);

    if (!detected.ok) throw new BadRequestException(detected.message);

    const quota = this.isStaff(user) ? QUOTA_STAFF_BYTES : QUOTA_STUDENT_BYTES;

    if ((await this.usedBytes(user.id)) + file.buffer.length > quota) {
      throw new PayloadTooLargeException(
        'Your storage limit is full. Delete an old file or ask an admin.',
      );
    }

    const now = new Date();
    const folder = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const storageKey = `${folder}/${randomBytes(16).toString('hex')}`;
    const target = this.pathOf(storageKey);

    await fs.mkdir(path.dirname(target), { recursive: true, mode: 0o750 });
    // "wx": never overwrite an existing file.
    await fs.writeFile(target, file.buffer, { flag: 'wx', mode: 0o640 });

    const doc: ClassFile = {
      _id: new ObjectId(),
      purpose: input.purpose,
      ownerId: user.id,
      batchId: scope.batchId,
      ...(scope.examId ? { examId: scope.examId } : {}),
      ...(scope.assignmentId ? { assignmentId: scope.assignmentId } : {}),
      originalName: safeFileName(typedName, detected.ext),
      mime: detected.mime,
      ext: detected.ext,
      kind: detected.kind,
      size: file.buffer.length,
      sha256: createHash('sha256').update(file.buffer).digest('hex'),
      storageKey,
      createdAt: now,
    };

    try {
      await this.db.files().insertOne(doc);
    } catch (error) {
      await this.unlinkQuiet(storageKey);
      throw error;
    }

    if (this.isStaff(user)) {
      await this.audit.record({
        action: 'file.uploaded',
        ...this.audit.actor(user),
        targetType: 'file',
        targetId: doc._id.toHexString(),
        targetLabel: doc.originalName,
        meta: { purpose: doc.purpose, size: doc.size },
        ip,
      });
    }

    void this.sweepIfDue();

    return { file: toFileInfo(doc) };
  }

  /* --------------------------------------------------------- download */

  private async findFile(id: string) {
    const doc = await this.db.files().findOne({ _id: toObjectId(id, 'File') });

    if (!doc) throw new NotFoundException('File not found');

    return doc;
  }

  // Who may read a file. Anything unclear is "no".
  /** True when this user may open the file (the same check as a download). */
  async readableBy(user: ClassSessionUser, id: ObjectId): Promise<boolean> {
    const file = await this.db.files().findOne({ _id: id });
    return !!file && (await this.canRead(user, file));
  }

  private async canRead(user: ClassSessionUser, file: ClassFile): Promise<boolean> {
    if (file.ownerId === user.id) return true;
    if (user.role === 'super_admin') return true;

    // Finance invoices: Admins who may see Investment & Earning.
    if (file.purpose === 'finance_invoice') {
      return user.role === 'admin' && this.mayPermission(user, ['finance.view', 'finance.manage']);
    }

    if (user.role === 'admin' || user.role === 'teacher') {
      const keys: Record<FilePurpose, string[]> = {
        resource: ['resources.manage'],
        resource_instruction: ['resources.manage'],
        exam_question_image: ['exams.manage'],
        exam_answer: ['evaluation.manage', 'exams.manage'],
        assignment_submission: ['evaluation.manage', 'assignments.manage'],
        assignment_instruction: ['evaluation.manage', 'assignments.manage'],
        finance_invoice: ['finance.view', 'finance.manage'],
      };

      if (!this.mayPermission(user, keys[file.purpose])) return false;
      if (!(await this.manageable(user, file.batchId))) return false;

      // Resource files: the same who-sees-what rules as the resource list.
      if (file.purpose === 'resource' || file.purpose === 'resource_instruction') {
        return this.staffReadsResourceFile(user, file);
      }

      // Files of an assignment: only its own teacher (and Admins).
      if (file.purpose === 'assignment_submission' || file.purpose === 'assignment_instruction') {
        const id = file.purpose === 'assignment_submission' ? file.assignmentId : file.refId;
        const assignment = id ? await this.db.assignments().findOne({ _id: id }) : null;

        return !!assignment && ownsAssignment(user, assignment);
      }

      return true;
    }

    if (user.role !== 'student' || !file.refType || !file.refId) return false;

    try {
      if (file.purpose === 'resource' && file.refType === 'resource') {
        const resource = await this.db.resources().findOne({
          _id: file.refId,
          batchId: file.batchId,
          status: 'published',
        });

        if (!resource || !studentMaySee(resource)) return false;
        if (resource.releaseAt && resource.releaseAt.getTime() > Date.now()) return false;

        await this.access.studentEnrollment(user, file.batchId);

        return true;
      }

      if (file.purpose === 'assignment_instruction' && file.refType === 'assignment') {
        const assignment = await this.db
          .assignments()
          .findOne({ _id: file.refId, batchId: file.batchId, status: 'published' });

        if (!assignment?.instructionFileId?.equals(file._id)) return false;

        await this.access.studentEnrollment(user, file.batchId);

        return true;
      }

      if (file.purpose === 'exam_question_image' && file.refType === 'exam') {
        const exam = await this.db
          .exams()
          .findOne({ _id: file.refId, batchId: file.batchId, status: 'published' });

        if (!exam) return false;

        await this.access.studentEnrollment(user, file.batchId);

        // The paper is visible only after the student started.
        return (
          (await this.db
            .examAttempts()
            .countDocuments({ examId: exam._id, userId: new ObjectId(user.id) })) > 0
        );
      }
    } catch {
      return false;
    }

    return false;
  }

  // The file of a resource is readable by whoever may see that resource
  // (drafts of others, other teachers' classes and Admin-only items stay closed).
  // Only an Admin / Super Admin may read a teacher instruction.
  private async staffReadsResourceFile(user: ClassSessionUser, file: ClassFile) {
    if (file.refType !== 'resource' || !file.refId) return false;

    const resource = await this.db.resources().findOne({ _id: file.refId, batchId: file.batchId });

    if (!resource) return false;

    if (file.purpose === 'resource_instruction') {
      if (!resource.instructionFileId?.equals(file._id)) return false;
    } else if (!resource.fileId?.equals(file._id)) {
      return false;
    }

    const admin = user.role === 'admin' || user.role === 'super_admin';

    if (file.purpose === 'resource_instruction' && !admin) {
      // The teacher of the class may read it, only where he may see the resource.
      if (!resource.sessionId) return false;
    }

    let mine: Set<string> | 'all' = 'all';

    if (!admin) {
      const rows = await this.db
        .sessions()
        .find({ batchId: file.batchId, teacherIds: new ObjectId(user.id) }, { projection: { _id: 1 } })
        .toArray();

      mine = new Set(rows.map((r) => r._id.toHexString()));
    }

    const maker =
      resource.createdBy && ObjectId.isValid(resource.createdBy)
        ? await this.db.users().findOne({ _id: new ObjectId(resource.createdBy) })
        : null;

    // The instruction is for the teachers of the class the resource is in now.
    if (file.purpose === 'resource_instruction' && !admin) {
      if (mine === 'all' || !mine.has(resource.sessionId!.toHexString())) return false;
    }

    return resourceAccess(user, mine, resource, maker?.role === 'teacher' ? 'teacher' : 'admin').see;
  }

  // Checks the access and returns what the controller needs to send it.
  async open(user: ClassSessionUser, id: string) {
    throttle(`class-download:${user.id}`, 300, 10 * 60 * 1000);

    const file = await this.findFile(id);

    // 404 and not 403, so ids cannot be probed.
    if (!(await this.canRead(user, file))) throw new NotFoundException('File not found');

    const absolute = this.pathOf(file.storageKey);

    try {
      await fs.access(absolute);
    } catch {
      throw new NotFoundException('File not found');
    }

    return {
      file,
      stream: () => createReadStream(absolute),
    };
  }

  /* -------------------------------------------------------- lifecycle */

  // Info of files for lists (name, size, type).
  async infoMap(ids: Array<ObjectId | string | undefined | null>) {
    const list = ids
      .filter(Boolean)
      .map((id) => (typeof id === 'string' ? new ObjectId(id) : (id as ObjectId)));

    if (!list.length) return new Map<string, ClassFileInfo>();

    const rows = await this.db.files().find({ _id: { $in: list } }).toArray();

    return new Map(rows.map((row) => [row._id.toHexString(), toFileInfo(row)]));
  }

  // The file must exist, match what it is used for and not belong to
  // something else yet.
  async check(fileId: string, expect: FileExpect, ref?: { type: FileRefType; id: ObjectId }) {
    if (!/^[a-f0-9]{24}$/.test(fileId)) {
      throw new BadRequestException('The uploaded file was not found. Upload it again.');
    }

    const file = await this.db.files().findOne({ _id: new ObjectId(fileId) });

    const same =
      file &&
      file.purpose === expect.purpose &&
      file.batchId.equals(expect.batchId) &&
      (!expect.ownerId || file.ownerId === expect.ownerId) &&
      (!expect.examId || file.examId?.equals(expect.examId)) &&
      (!expect.assignmentId || file.assignmentId?.equals(expect.assignmentId));

    if (!file || !same) {
      throw new BadRequestException('The uploaded file was not found. Upload it again.');
    }

    if (file.refType && !(ref && file.refType === ref.type && file.refId?.equals(ref.id))) {
      throw new BadRequestException('This file is already used somewhere else.');
    }

    return file;
  }

  async bind(fileId: ObjectId, ref: { type: FileRefType; id: ObjectId }) {
    await this.db
      .files()
      .updateOne(
        { _id: fileId },
        { $set: { refType: ref.type, refId: ref.id, attachedAt: new Date() } },
      );
  }

  async discard(fileId: ObjectId | string | undefined | null) {
    if (!fileId) return;

    const _id = typeof fileId === 'string' ? new ObjectId(fileId) : fileId;
    const file = await this.db.files().findOne({ _id });

    if (!file) return;

    await this.db.files().deleteOne({ _id });
    await this.unlinkQuiet(file.storageKey);
  }

  async discardMany(ids: Array<ObjectId | string | undefined | null>) {
    for (const id of ids) await this.discard(id);
  }

  async discardWhere(filter: Record<string, unknown>) {
    const rows = await this.db.files().find(filter, { projection: { _id: 1 } }).toArray();

    for (const row of rows) await this.discard(row._id as ObjectId);
  }

  // The owner can delete a file that is not used yet (changed their mind).
  async removeUnattached(user: ClassSessionUser, id: string) {
    const file = await this.findFile(id);

    if (file.ownerId !== user.id) throw new NotFoundException('File not found');

    if (file.refType) {
      throw new ForbiddenException('This file is already in use. Remove it from where it is used.');
    }

    await this.discard(file._id);

    return { success: true };
  }

  // Deletes files nobody attached within a day (abandoned uploads).
  async sweepOrphans(now = new Date()) {
    const rows = await this.db
      .files()
      .find({
        refType: { $exists: false },
        createdAt: { $lt: new Date(now.getTime() - ORPHAN_AFTER_MS) },
      })
      .limit(200)
      .toArray();

    for (const row of rows) await this.discard(row._id);

    return rows.length;
  }

  private async sweepIfDue() {
    if (Date.now() - this.lastSweep < SWEEP_EVERY_MS) return;

    this.lastSweep = Date.now();

    try {
      await this.sweepOrphans();
    } catch (error: any) {
      this.logger.warn(`Orphan sweep failed: ${error?.message ?? error}`);
    }
  }

  purposeRule(purpose: FilePurpose) {
    return FILE_PURPOSES[purpose];
  }
}