// frontend/src/components/class/classroom/ClassroomHome.tsx
//
// "Classroom" menu page: the courses whose class slides this user may see.
// Choosing a course opens its course page (for example /fc-batch01).

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FiArrowRight, FiMonitor, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { classroomCourses, type ClassroomCourse } from '@/lib/class/classClassroomApi';
import { useClassUser } from '../shared/ClassGuard';

const HINT: Record<string, string> = {
  super_admin: 'Open every class, present it and download the PDF.',
  admin: 'Open every class, present it and download the PDF.',
  teacher: 'Open and present the classes you are assigned to.',
  student: 'See your classes here. The PDF of each class appears after the class.',
};

export default function ClassroomHome() {
  const user = useClassUser();
  const [courses, setCourses] = useState<ClassroomCourse[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    classroomCourses()
      .then(setCourses)
      .catch((e) => setError(apiError(e, 'Could not load the classroom.')));
  }, []);

  return (
    <div className="mx-auto max-w-5xl">
      <section className="rounded-2xl bg-[#263D55] p-7 text-white shadow-card sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F0C9BE]">Classroom</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Class slides</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200">{HINT[user.role]}</p>
      </section>

      <h2 className="mb-4 mt-8 font-display text-xl font-extrabold text-[#263D55]">Courses</h2>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {!courses && !error && (
        <div className="flex h-32 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {courses && courses.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm leading-6 text-slate-500">
          No class slides for you yet.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {courses?.map((course) => (
          <Link
            key={course.key}
            href={course.href}
            className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:border-[#3A5A78] hover:shadow-card"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
              <FiMonitor aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-bold text-[#263D55]">{course.title}</h3>
            <p className="text-xs font-semibold text-[#3A5A78]">{course.subtitle}</p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#3A5A78]">
              Open classes
              <FiArrowRight aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
