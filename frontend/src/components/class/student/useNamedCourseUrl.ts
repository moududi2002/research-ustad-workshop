// frontend/src/components/class/student/useNamedCourseUrl.ts
//
// Older links and bookmarks have the id of the batch in the address. They
// still open; this only changes the address to the name of the course:
// /class/student/courses/research-foundation-course-batch-01

'use client';

import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { getMyCourses } from '@/lib/class/classAcademicApi';
import { isIdParam } from '@/lib/class/useNamedAddress';

export default function useNamedCourseUrl() {
  const { batchId } = useParams<{ batchId: string }>();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isIdParam(batchId)) return undefined;

    let left = false;

    getMyCourses()
      .then((rows) => {
        const slug = rows.find((row) => row.batch.id === batchId)?.batch.slug;

        if (slug && !left) {
          router.replace(pathname.replace(batchId, slug) + window.location.search, { scroll: false });
        }
      })
      .catch(() => undefined);

    return () => {
      left = true;
    };
  }, [batchId, pathname, router]);
}
