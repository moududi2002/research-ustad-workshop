// frontend/src/lib/class/classAcademicApi.ts
//
// Courses, batches, modules, classes, enrollment, "my courses".

import { classApi } from './classApi';

import type { AvatarInfo } from './classProfileApi';

export type CourseStatus = 'draft' | 'published' | 'archived';
export type BatchStatus = 'upcoming' | 'running' | 'completed';
export type SessionStatus = 'scheduled' | 'completed' | 'cancelled';
export type EnrollmentStatus = 'active' | 'suspended' | 'completed' | 'dropped';

export interface CourseRow {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  status: CourseStatus;
  batchCount?: number;
  studentCount?: number;
}

export interface BatchRow {
  id: string;
  // Its name in the link.
  slug?: string;
  courseId: string;
  name: string;
  code: string;
  status: BatchStatus;
  startDate: string | null;
  endDate: string | null;
  capacity: number;
  autoEnroll: boolean;
  teacherIds: string[];
  studentCount?: number;
}

export interface TeacherOption {
  id: string;
  fullName: string;
  email: string;
  avatar: AvatarInfo;

}

export interface SessionRow {
  id: string;
  moduleId: string;
  batchId: string;
  title: string;
  summary: string;
  order: number;
  startsAt: string | null;
  durationMinutes: number | null;
  status: SessionStatus;
  teacherIds?: string[];
  teachers?: { id: string; fullName: string; profileUrl?: string | null }[];
}

export interface ModuleRow {
  id: string;
  courseId: string;
  title: string;
  summary: string;
  order: number;
  sessions: SessionRow[];
}

export interface BatchCurriculum {
  course: CourseRow;
  batch: BatchRow;
  modules: ModuleRow[];
  enrollment?: { status: EnrollmentStatus };
}

export interface EnrollmentRow {
  id: string;
  batchId: string;
  batchCode: string;
  batchName: string;
  userId: string;
  studentId: string | null;
  fullName: string;
  email: string;
  avatar: AvatarInfo;
  status: EnrollmentStatus;
  source: 'manual' | 'sync' | 'auto';
  enrolledAt: string;
}

export interface EnrollmentsPage {
  page: number;
  pageSize: number;
  total: number;
  rows: EnrollmentRow[];
}

export interface StudentOption {
  id: string;
  fullName: string;
  email: string;
  studentId: string | null;
  avatar: AvatarInfo;
}

export interface EnrollResult {
  added: number;
  skipped: number;
  full: number;
  notStudents: number;
}

export interface MyCourse {
  enrollmentId: string;
  status: EnrollmentStatus;
  course: { id: string; title: string; summary: string };
  batch: {
    id: string;
    // Its name in the link, for example research-foundation-course-batch-01.
    slug?: string | null;
    name: string;
    code: string;
    status: BatchStatus;
    startDate: string | null;
    endDate: string | null;
  };
  totalClasses: number;
  completedClasses: number;
}

export interface TeachingBatch {
  batch: { id: string; name: string; code: string; status: BatchStatus };
  course: { id: string; title: string };
  studentCount: number;
  classes: {
    id: string;
    title: string;
    moduleTitle: string;
    startsAt: string | null;
    durationMinutes: number | null;
    status: SessionStatus;
  }[];
}

const A = '/academic';

/* ---------------------------------------------------------- courses */

export async function listCourses() {
  const { data } = await classApi.get<{ rows: CourseRow[] }>(`${A}/courses`);
  return data.rows;
}

export async function saveCourse(
  id: string | null,
  body: { title?: string; summary?: string; description?: string; status?: CourseStatus },
) {
  const { data } = id
    ? await classApi.patch<{ course: CourseRow }>(`${A}/courses/${id}`, body)
    : await classApi.post<{ course: CourseRow }>(`${A}/courses`, body);

  return data.course;
}

export async function deleteCourse(id: string) {
  await classApi.delete(`${A}/courses/${id}`);
}

/* ---------------------------------------------------------- batches */

export async function listBatches(courseId?: string) {
  const { data } = await classApi.get<{ rows: BatchRow[] }>(`${A}/batches`, {
    params: courseId ? { courseId } : undefined,
  });

  return data.rows;
}

export interface BatchInput {
  courseId?: string;
  name?: string;
  code?: string;
  status?: BatchStatus;
  startDate?: string | null;
  endDate?: string | null;
  capacity?: number;
  autoEnroll?: boolean;
  teacherIds?: string[];
}

export async function saveBatch(id: string | null, body: BatchInput) {
  const { data } = id
    ? await classApi.patch<{ batch: BatchRow }>(`${A}/batches/${id}`, body)
    : await classApi.post<{ batch: BatchRow }>(`${A}/batches`, body);

  return data.batch;
}

export async function deleteBatch(id: string) {
  await classApi.delete(`${A}/batches/${id}`);
}

export async function listTeachers() {
  const { data } = await classApi.get<{ rows: TeacherOption[] }>(`${A}/teachers`);
  return data.rows;
}

/* ------------------------------------------------ curriculum / classes */

export async function getBatchCurriculum(batchId: string) {
  const { data } = await classApi.get<BatchCurriculum>(
    `${A}/batches/${batchId}/curriculum`,
  );

  return data;
}

export async function saveModule(
  courseId: string,
  id: string | null,
  body: { title?: string; summary?: string },
) {
  if (id) await classApi.patch(`${A}/modules/${id}`, body);
  else await classApi.post(`${A}/courses/${courseId}/modules`, body);
}

export async function deleteModule(id: string) {
  await classApi.delete(`${A}/modules/${id}`);
}

export async function reorderModules(courseId: string, ids: string[]) {
  await classApi.post(`${A}/courses/${courseId}/modules/reorder`, { ids });
}

export interface SessionInput {
  moduleId?: string;
  title?: string;
  summary?: string;
  startsAt?: string | null;
  durationMinutes?: number;
  teacherIds?: string[];
  status?: SessionStatus;
}

export async function saveSession(
  batchId: string,
  id: string | null,
  body: SessionInput,
) {
  if (id) await classApi.patch(`${A}/sessions/${id}`, body);
  else await classApi.post(`${A}/batches/${batchId}/sessions`, body);
}

export async function deleteSession(id: string) {
  await classApi.delete(`${A}/sessions/${id}`);
}

export async function reorderSessions(
  batchId: string,
  moduleId: string,
  ids: string[],
) {
  await classApi.post(
    `${A}/batches/${batchId}/modules/${moduleId}/sessions/reorder`,
    { ids },
  );
}

/* ------------------------------------------------------- enrollment */

export async function listEnrollments(params: {
  batchId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const { data } = await classApi.get<EnrollmentsPage>(`${A}/enrollments`, {
    params,
  });

  return data;
}

export async function searchStudents(search: string, batchId?: string) {
  const { data } = await classApi.get<{ rows: StudentOption[] }>(`${A}/students`, {
    params: { search, batchId },
  });

  return data.rows;
}

export async function enrollStudents(batchId: string, userIds: string[]) {
  const { data } = await classApi.post<EnrollResult>(`${A}/enrollments`, {
    batchId,
    userIds,
  });

  return data;
}

export async function syncAllStudents(batchId: string) {
  const { data } = await classApi.post<EnrollResult>(
    `${A}/batches/${batchId}/sync-students`,
  );

  return data;
}

export async function setEnrollmentStatus(id: string, status: EnrollmentStatus) {
  await classApi.patch(`${A}/enrollments/${id}`, { status });
}

export async function removeEnrollment(id: string) {
  await classApi.delete(`${A}/enrollments/${id}`);
}

/* ------------------------------------------------- student / teacher */

export async function getMyCourses() {
  const { data } = await classApi.get<{ rows: MyCourse[] }>('/learn/courses');
  return data.rows;
}

export async function getMyBatch(batchId: string) {
  const { data } = await classApi.get<BatchCurriculum>(`/learn/courses/${batchId}`);
  return data;
}

export async function getMyTeaching() {
  const { data } = await classApi.get<{ rows: TeachingBatch[] }>('/learn/teaching');
  return data.rows;
}