// backend/src/class/utils/class-link-names.ts
//
// Readable names for the links of the LMS:
//   /class/student/courses/research-foundation-course-batch-01
//   /class/student/watch/class-02                      (recording of the class)
//   /class/student/watch/class-02-highlighted-paper    (its other resources)
//   /class/teacher/assignments/from-research-interest-to-research-gap
// Nothing is stored: the names come from the titles, so they need no
// migration. Links with the id keep working.

const MAX_LENGTH = 70;

// A title without any Latin letter or number gets the fallback (exam, exam-2).
export function linkName(title: string, fallback: string) {
  const name = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  if (!name) return fallback;

  return name.length <= MAX_LENGTH ? name : name.slice(0, MAX_LENGTH + 1).replace(/-[^-]*$/, '');
}

export const isIdParam = (value: string) => /^[a-f0-9]{24}$/i.test(value);

// "Research Foundation Course-2026" + "Batch-01".
export function courseLinkName(courseTitle: string, batchName: string) {
  return `${linkName(courseTitle.replace(/[\s-]*\b20\d\d\s*$/, ''), 'course')}-${linkName(batchName, 'batch')}`;
}

// 2 -> class-02
export const classLinkName = (n: number) => `class-${String(n).padStart(2, '0')}`;

// The title without its own "Class-02:" / "Session 01 –" at the start.
const ownTitle = (title: string) =>
  linkName(title.replace(/^\s*(class|session)[\s-]*\d+\s*[-–—:|.]*\s*/i, '') || title, 'resource');

// "Assignment: From Interest to Gap" -> the word is already in the link.
export const workLinkName = (title: string, kind: 'exam' | 'assignment') =>
  linkName(title.replace(/^\s*(exam|assignment)\s*[-–—:|]\s*/i, '') || title, kind);

// The first one keeps the plain name, the next ones get -2, -3, …
export function freeName(name: string, taken: Set<string>) {
  let free = name;

  for (let i = 2; taken.has(free); i += 1) free = `${name}-${i}`;
  taken.add(free);

  return free;
}

interface NamedResource {
  id: string;
  title: string;
  isVideo: boolean;
  // Number of its class in the course (1 = first), null = course resource.
  classNumber: number | null;
}

// Resources of one batch, oldest first, so a new one never renames an older
// one. The first video of a class is the class itself.
export function resourceLinkNames(resources: NamedResource[]): Map<string, string> {
  const names = new Map<string, string>();
  const taken = new Set<string>();

  for (const r of resources) {
    if (!r.isVideo || r.classNumber === null) continue;

    const name = classLinkName(r.classNumber);

    if (taken.has(name)) continue;
    taken.add(name);
    names.set(r.id, name);
  }

  for (const r of resources) {
    if (names.has(r.id)) continue;

    const title = ownTitle(r.title);
    const name = r.classNumber === null ? title : `${classLinkName(r.classNumber)}-${title}`;

    names.set(r.id, freeName(name, taken));
  }

  return names;
}
