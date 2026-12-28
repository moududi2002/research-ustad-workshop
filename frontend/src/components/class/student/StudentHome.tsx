// frontend/src/components/class/student/StudentHome.tsx

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FiArrowRight, FiBookOpen, FiRefreshCw } from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDay } from '@/lib/class/dhakaTime';
import { getMyCourses, type MyCourse } from '@/lib/class/classAcademicApi';
import { useServerClock } from '@/lib/class/classTime';
import { getMyPrograms, registrationForBatch, type MyPrograms } from '@/lib/class/classProgramsApi';
import { getStudentRoutine, type StudentRoutineRow } from '@/lib/class/classRoutineApi';
import { StatusBadge } from '../admin/academic/statusBadges';
import { useClassUser } from '../shared/ClassGuard';
import ClassShell from '../shared/ClassShell';
import NextClassCard, { pickNextClass } from './NextClassCard';
import StudentCertificates from './StudentCertificates';
import StudentIdCard from './StudentIdCard';
import { STUDENT_NAV } from './studentNav';

export default function StudentHome() {
  const user = useClassUser();
  const [courses, setCourses] = useState<MyCourse[] | null>(null);
  const [error, setError] = useState('');
  const [my, setMy] = useState<MyPrograms | null>(null);
  const [routine, setRoutine] = useState<StudentRoutineRow[]>([]);
  const [serverNow, setServerNow] = useState<string | null>(null);
  const nowMs = useServerClock(serverNow);

  useEffect(() => {
    getMyCourses()
      .then(setCourses)
      .catch((err) => setError(apiError(err, 'Unable to load your courses.')));
  }, []);

  useEffect(() => {
    // Loading the programs also adds the student to the batches they just
    // registered for, so the course list is read again afterwards.
    getMyPrograms()
      .then(async (data) => {
        setMy(data);

        if (data.programs.some((p) => p.batches.some((b) => b.enrollment))) {
          setCourses(await getMyCourses());
          setError('');
        }
      })
      .catch(() => undefined);
  }, []);

  // Next class + countdown; refreshed every 30 seconds so the link appears on time.
  useEffect(() => {
    const load = () =>
      getStudentRoutine()
        .then((data) => {
          setRoutine(data.rows);
          setServerNow(data.serverNow);
        })
        .catch(() => undefined);

    void load();

    const timer = window.setInterval(load, 30000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <ClassShell nav={STUDENT_NAV}>
      <section className="rounded-2xl bg-[#263D55] p-7 text-white shadow-card sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F0C9BE]">
          Student Dashboard
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
          Welcome, {user.fullName}
        </h1>
        {user.studentId && (
          <p className="mt-2 text-sm text-slate-200">
            Student ID: <strong>{user.studentId}</strong>
          </p>
        )}
      </section>

      <StudentIdCard data={my} />

      {routine.length > 0 && (
        <div className="mt-6">
          <NextClassCard row={pickNextClass(routine, nowMs)} nowMs={nowMs} />
        </div>
      )}

      <h2 className="mb-4 mt-8 font-display text-xl font-extrabold text-[#263D55]">My courses</h2>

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
          You are not enrolled in a course yet. Once the Research Ustad team adds you to a batch, it will appear here.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {courses?.map((item) => {
          const percent = item.totalClasses
            ? Math.round((item.completedClasses / item.totalClasses) * 100)
            : 0;
          const suspended = item.status === 'suspended';
          const registration = registrationForBatch(my, item.batch.id);

          const body = (
            <>
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F8FB] text-[#3A5A78]">
                  <FiBookOpen aria-hidden="true" />
                </span>
                <StatusBadge status={item.status === 'active' ? item.batch.status : item.status} />
              </div>

              <h3 className="mt-4 font-display text-lg font-bold text-[#263D55]">{item.course.title}</h3>
              <p className="text-xs font-semibold text-[#3A5A78]">
                {item.batch.name} · {item.batch.code}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {formatDay(item.batch.startDate)} → {formatDay(item.batch.endDate)}
              </p>
              {registration && (
                <p className="mt-2 inline-block rounded-lg bg-[#F5F8FB] px-2.5 py-1 text-xs font-semibold text-slate-600">
                  Registration ID: <strong className="text-[#263D55]">{registration.registrationId}</strong>
                </p>
              )}

              {suspended ? (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                  Your access is suspended. Please contact the Research Ustad team.
                </p>
              ) : (
                <>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[#3A5A78]" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {item.completedClasses} of {item.totalClasses} classes completed
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#3A5A78]">
                    Open course <FiArrowRight aria-hidden="true" />
                  </span>
                </>
              )}
            </>
          );

          return suspended ? (
            <div key={item.enrollmentId} className="rounded-2xl border border-slate-200 bg-white p-6 opacity-80 shadow-soft">
              {body}
            </div>
          ) : (
            <Link
              key={item.enrollmentId}
              href={`/class/student/courses/${item.batch.slug ?? item.batch.id}`}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition hover:border-[#3A5A78]/40"
            >
              {body}
            </Link>
          );
        })}
      </div>

      {/* Shown only when the student has a certificate. */}
      <StudentCertificates />
    </ClassShell>
  );
}