// frontend/src/lib/class/defaultBatch.ts
//
// Which batch a batch picker starts on. Batch lists come newest first; the
// picker starts on the OLDEST batch of the newest batch's course, so while
// Batch-01 runs it is selected everywhere and Batch-02 is picked by hand.

interface BatchLike {
  id: string;
  courseTitle?: string;
  courseId?: string;
}

const courseOf = (b: BatchLike) => b.courseTitle ?? b.courseId ?? '';

export function defaultBatchId(rows: BatchLike[]): string {
  if (!rows.length) return '';
  const course = courseOf(rows[0]);
  const same = rows.filter((b) => courseOf(b) === course);
  return same[same.length - 1].id;
}
