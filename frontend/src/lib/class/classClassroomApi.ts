// frontend/src/lib/class/classClassroomApi.ts
//
// Classroom: courses whose slides the user may see, and per-class access.

import { classApi } from './classApi';

export interface ClassroomCourse {
  key: string;
  title: string;
  subtitle: string;
  href: string;
}

export interface ClassroomClassRow {
  number: number;
  slug: string;
  /** e.g. "Class 01 · Part 1" (older backends: missing) */
  label?: string;
  sessionId: string | null;
  title: string | null;
  startsAt: string | null;
  endsAt: string | null;
  status: string | null;
  finished: boolean;
  teachers: string[];
  canOpen: boolean;
  canDownload: boolean;
}

export interface ClassroomCourseView extends ClassroomCourse {
  role: string;
  canPresent: boolean;
  batch: { id: string; code: string; name: string } | null;
  classes: ClassroomClassRow[];
}

export async function classroomCourses() {
  const { data } = await classApi.get<ClassroomCourse[]>('/classroom/courses');
  return data;
}

export async function classroomCourse(key: string) {
  const { data } = await classApi.get<ClassroomCourseView>(`/classroom/${encodeURIComponent(key)}`);
  return data;
}

/** Classroom Management: every course batch with a classroom, oldest first. */
export interface ClassroomManaged {
  key: string;
  course: string;
  batch: string;
  href: string;
  legacyLive: boolean;
}

export async function classroomManaged() {
  const { data } = await classApi.get<ClassroomManaged[]>('/classroom/manage');
  return data;
}
