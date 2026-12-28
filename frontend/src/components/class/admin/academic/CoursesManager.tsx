// frontend/src/components/class/admin/academic/CoursesManager.tsx
//
// Courses and their batches. Each batch links to its curriculum and students.

'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiEdit2,
  FiLayers,
  FiPlus,
  FiRefreshCw,
  FiTrash2,
  FiUsers,
} from 'react-icons/fi';

import { apiError } from '@/lib/class/classApi';
import { formatDay } from '@/lib/class/dhakaTime';
import {
  deleteBatch,
  deleteCourse,
  listBatches,
  listCourses,
  listTeachers,
  type BatchRow,
  type CourseRow,
  type TeacherOption,
} from '@/lib/class/classAcademicApi';
import BatchFormModal from './BatchFormModal';
import CourseFormModal from './CourseFormModal';
import { StatusBadge } from './statusBadges';

export default function CoursesManager() {
  const [courses, setCourses] = useState<CourseRow[] | null>(null);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [courseModal, setCourseModal] = useState<{ course: CourseRow | null } | null>(null);
  const [batchModal, setBatchModal] = useState<{ course: CourseRow; batch: BatchRow | null } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [courseRows, batchRows, teacherRows] = await Promise.all([
        listCourses(),
        listBatches(),
        listTeachers(),
      ]);

      setCourses(courseRows);
      setBatches(batchRows);
      setTeachers(teacherRows);
    } catch (err) {
      setError(apiError(err, 'Unable to load courses.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function removeCourse(course: CourseRow) {
    if (!window.confirm(`Delete the course "${course.title}"? This cannot be undone.`)) return;

    try {
      await deleteCourse(course.id);
      toast.success('Course deleted');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the course.'));
    }
  }

  async function removeBatch(batch: BatchRow) {
    if (!window.confirm(`Delete the batch ${batch.code}? This cannot be undone.`)) return;

    try {
      await deleteBatch(batch.id);
      toast.success('Batch deleted');
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Unable to delete the batch.'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#263D55]">Courses &amp; batches</h1>
          <p className="mt-1 text-sm text-slate-500">
            A course has batches (runs of the course). Open a batch to build its modules and classes.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            title="Refresh"
            className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50"
          >
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={() => setCourseModal({ course: null })}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3A5A78] px-5 py-3 text-sm font-bold text-white hover:bg-[#263D55]"
          >
            <FiPlus aria-hidden="true" /> New course
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && !courses && (
        <div className="flex h-40 items-center justify-center gap-3 text-sm text-slate-500">
          <FiRefreshCw className="animate-spin text-[#3A5A78]" /> Loading...
        </div>
      )}

      {courses && courses.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No courses yet. Create the first one.
        </div>
      )}

      {courses?.map((course) => {
        const courseBatches = batches.filter((batch) => batch.courseId === course.id);

        return (
          <section key={course.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-lg font-extrabold text-[#263D55]">{course.title}</h2>
                  <StatusBadge status={course.status} />
                </div>
                {course.summary && <p className="mt-1 text-sm text-slate-500">{course.summary}</p>}
                <p className="mt-2 text-xs font-semibold text-slate-400">
                  {course.batchCount ?? 0} batch(es) · {course.studentCount ?? 0} enrolled student(s)
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setBatchModal({ course, batch: null })} className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F8FB] px-3 py-2 text-xs font-bold text-[#3A5A78] hover:bg-slate-100">
                  <FiPlus aria-hidden="true" /> Add batch
                </button>
                <button type="button" onClick={() => setCourseModal({ course })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  <FiEdit2 aria-hidden="true" /> Edit
                </button>
                <button type="button" onClick={() => void removeCourse(course)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">
                  <FiTrash2 aria-hidden="true" /> Delete
                </button>
              </div>
            </div>

            {courseBatches.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No batches yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#F5F8FB] text-xs font-bold uppercase tracking-wide text-slate-500">
                    <tr>
                      {['Batch', 'Status', 'Dates', 'Students', 'Actions'].map((name) => (
                        <th key={name} scope="col" className="px-5 py-3">{name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courseBatches.map((batch) => (
                      <tr key={batch.id} className="hover:bg-[#F5F8FB]/60">
                        <td className="px-5 py-4">
                          <p className="font-bold text-slate-900">{batch.name}</p>
                          <p className="text-xs font-semibold text-[#3A5A78]">{batch.code}</p>
                          {batch.autoEnroll && <p className="text-[11px] text-emerald-700">Auto-enroll on</p>}
                        </td>
                        <td className="px-5 py-4"><StatusBadge status={batch.status} /></td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          {formatDay(batch.startDate)} → {formatDay(batch.endDate)}
                        </td>
                        <td className="px-5 py-4 text-slate-700">
                          {batch.studentCount ?? 0}
                          {batch.capacity > 0 && <span className="text-slate-400"> / {batch.capacity}</span>}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-2">
                            <Link href={`/class/admin/batches/${batch.slug ?? batch.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#263D55] px-3 py-2 text-xs font-bold text-white hover:bg-[#3A5A78]">
                              <FiLayers aria-hidden="true" /> Curriculum
                            </Link>
                            <Link href={`/class/admin/enrollments?batch=${batch.slug ?? batch.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                              <FiUsers aria-hidden="true" /> Students
                            </Link>
                            <button type="button" onClick={() => setBatchModal({ course, batch })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                              <FiEdit2 aria-hidden="true" /> Edit
                            </button>
                            <button type="button" onClick={() => void removeBatch(batch)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">
                              <FiTrash2 aria-hidden="true" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}

      {courseModal && (
        <CourseFormModal
          course={courseModal.course}
          onClose={() => setCourseModal(null)}
          onSaved={() => {
            setCourseModal(null);
            void load();
          }}
        />
      )}

      {batchModal && (
        <BatchFormModal
          courseId={batchModal.course.id}
          courseTitle={batchModal.course.title}
          batch={batchModal.batch}
          teachers={teachers}
          onClose={() => setBatchModal(null)}
          onSaved={() => {
            setBatchModal(null);
            void load();
          }}
        />
      )}
    </div>
  );
}