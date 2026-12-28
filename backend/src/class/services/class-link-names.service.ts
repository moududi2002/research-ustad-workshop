// backend/src/class/services/class-link-names.service.ts
//
// Turns the readable names in the links into ids and back. It does NOT decide
// access: the services that get the id check that as before.
//
// Course, exam and assignment names are the same for everybody. Oldest first,
// so a new one never renames an older one. Resource names (class-02) are per
// student, because every batch has its own Class 02.

import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { ObjectId } from 'mongodb';

import { ClassDatabaseService } from '../database/class-database.service';
import { ClassSessionUser } from '../types/class.types';
import {
  courseLinkName,
  freeName,
  isIdParam,
  linkName,
  resourceLinkNames,
  workLinkName,
} from '../utils/class-link-names';
import { studentCanOpenNow } from '../utils/class-resource-access';

export type Names = Map<string, string>; // id -> name

const OLDEST_FIRST = { createdAt: 1, _id: 1 } as const;

const idOf = (names: Names, value: string, label: string) => {
  if (isIdParam(value)) return value;

  for (const [id, name] of names) if (name === value.toLowerCase()) return id;

  throw new NotFoundException(`${label} not found`);
};

@Injectable()
export class ClassLinkNamesService {
  constructor(private readonly db: ClassDatabaseService) {}

  /* --------------------------------------------------- course + batch */

  async batchNames(): Promise<Names> {
    const [batches, courses] = await Promise.all([
      this.db
        .batches()
        .find({}, { projection: { name: 1, courseId: 1 } })
        .sort(OLDEST_FIRST)
        .toArray(),
      this.db.courses().find({}, { projection: { title: 1 } }).toArray(),
    ]);

    const title = new Map(courses.map((c) => [c._id.toHexString(), c.title]));
    const taken = new Set<string>();

    return new Map(
      batches.map((b) => [
        b._id.toHexString(),
        freeName(courseLinkName(title.get(b.courseId.toHexString()) ?? '', b.name), taken),
      ]),
    );
  }

  async batchId(value: string) {
    return isIdParam(value) ? value : idOf(await this.batchNames(), value, 'Course');
  }

  /* --------------------------------------------- exams + assignments */

  private async workNames(kind: 'exam' | 'assignment'): Promise<Names> {
    const options = { projection: { title: 1, batchId: 1 } };
    const [rows, batches] = await Promise.all([
      kind === 'exam'
        ? this.db.exams().find({}, options).sort(OLDEST_FIRST).toArray()
        : this.db.assignments().find({}, options).sort(OLDEST_FIRST).toArray(),
      this.db.batches().find({}, { projection: { name: 1 } }).toArray(),
    ]);

    const batchName = new Map(batches.map((b) => [b._id.toHexString(), b.name]));
    const taken = new Set<string>();

    return new Map(
      rows.map((row): [string, string] => {
        const name = workLinkName(row.title, kind);
        const batch = linkName(batchName.get(row.batchId.toHexString()) ?? '', 'batch');

        // The same work given again in another batch: …-batch-02.
        return [row._id.toHexString(), freeName(taken.has(name) ? `${name}-${batch}` : name, taken)];
      }),
    );
  }

  examNames() {
    return this.workNames('exam');
  }

  assignmentNames() {
    return this.workNames('assignment');
  }

  async examId(value: string) {
    return isIdParam(value) ? value : idOf(await this.examNames(), value, 'Exam');
  }

  async assignmentId(value: string) {
    return isIdParam(value) ? value : idOf(await this.assignmentNames(), value, 'Assignment');
  }

  /* ------------------------------------------- resources of a student */

  // Everything the student can open now.
  async resourceNames(user: ClassSessionUser): Promise<Names> {
    // Oldest enrollment first: joining another course never renames a link.
    const enrollments = await this.db
      .enrollments()
      .find({ userId: new ObjectId(user.id), status: { $in: ['active', 'completed'] } })
      .sort({ enrolledAt: 1, _id: 1 })
      .toArray();

    if (!enrollments.length) return new Map();

    const batchIds = enrollments.map((e) => e.batchId);

    const [batchNames, modules, sessions, resources] = await Promise.all([
      this.batchNames(),
      this.db
        .modules()
        .find({ courseId: { $in: enrollments.map((e) => e.courseId) } }, { projection: { order: 1 } })
        .sort({ order: 1, _id: 1 })
        .toArray(),
      this.db
        .sessions()
        .find(
          { batchId: { $in: batchIds }, status: { $ne: 'cancelled' } },
          { projection: { batchId: 1, moduleId: 1 } },
        )
        .sort({ order: 1, _id: 1 })
        .toArray(),
      this.db
        .resources()
        .find({ batchId: { $in: batchIds }, status: 'published' })
        .sort(OLDEST_FIRST)
        .toArray(),
    ]);

    const names: Names = new Map();
    const taken = new Set<string>();

    for (const batchId of batchIds) {
      // Classes in the order of the course page: by module, then by class.
      const number = new Map<string, number>();

      for (const m of modules) {
        for (const s of sessions) {
          if (s.batchId.equals(batchId) && s.moduleId.equals(m._id)) {
            number.set(s._id.toHexString(), number.size + 1);
          }
        }
      }

      const own = resourceLinkNames(
        resources
          .filter((r) => r.batchId.equals(batchId) && studentCanOpenNow(r))
          .map((r) => ({
            id: r._id.toHexString(),
            title: r.title,
            isVideo: r.type === 'mux' || r.type === 'youtube',
            classNumber: number.get(r.sessionId?.toHexString() ?? '') ?? null,
          })),
      );

      // Two courses can both have a "class-01": the later one gets the
      // course name in front.
      const course = batchNames.get(batchId.toHexString()) ?? 'course';

      for (const [id, name] of own) {
        names.set(id, freeName(taken.has(name) ? `${course}-${name}` : name, taken));
      }
    }

    return names;
  }

  async resourceId(user: ClassSessionUser, value: string) {
    return isIdParam(value) ? value : idOf(await this.resourceNames(user), value, 'Resource');
  }

  /* ------------------------------------------- links of the bell */

  // The id in a link of the LMS becomes its name. Ids without a name stay.
  async namedLinks<T extends { href: string }>(user: ClassSessionUser, rows: T[]): Promise<T[]> {
    const kinds: { find: RegExp; load: () => Promise<Names> }[] = [
      { find: /(\/courses\/|[?&]batch=)([a-f0-9]{24})/, load: () => this.batchNames() },
      { find: /(\/exams\/)([a-f0-9]{24})/, load: () => this.examNames() },
      { find: /(\/assignments\/)([a-f0-9]{24})/, load: () => this.assignmentNames() },
      { find: /(\/watch\/)([a-f0-9]{24})/, load: () => this.resourceNames(user) },
    ];

    for (const { find, load } of kinds) {
      if (!rows.some((row) => find.test(row.href))) continue;

      const names = await load();

      rows = rows.map((row) => ({
        ...row,
        href: row.href.replace(find, (_, before: string, id: string) => before + (names.get(id) ?? id)),
      }));
    }

    return rows;
  }
}

/* -------------------------------------------------- for @Param(…, Pipe) */

@Injectable()
export class BatchIdPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly names: ClassLinkNamesService) {}

  transform(value: string) {
    return this.names.batchId(value);
  }
}

@Injectable()
export class ExamIdPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly names: ClassLinkNamesService) {}

  transform(value: string) {
    return this.names.examId(value);
  }
}

@Injectable()
export class AssignmentIdPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly names: ClassLinkNamesService) {}

  transform(value: string) {
    return this.names.assignmentId(value);
  }
}
