// frontend/src/components/class/shared/TeacherLinks.tsx
//
// Teacher names. When the teacher has a profile link, the name is clickable
// and opens the profile in a new tab; otherwise it is plain text.
import Avatar from './Avatar';
import type { AvatarInfo } from '@/lib/class/classProfileApi';

export interface TeacherLinkItem {
  id?: string;
  fullName: string;
  profileUrl?: string | null;
  avatar?: AvatarInfo;
}

// Only real web links are made clickable.
const isWebLink = (value?: string | null): value is string =>
  typeof value === 'string' && /^https?:\/\/\S+$/i.test(value);

export default function TeacherLinks({
  teachers,
  empty,
}: {
  teachers: TeacherLinkItem[];
  // Shown when the list is empty (for example "No teacher assigned").
  empty?: string;
}) {
  if (teachers.length === 0) return empty ? <>{empty}</> : null;

  return (
    <>
      {teachers.map((teacher, index) => (
        <span key={`${teacher.id ?? teacher.fullName}-${index}`}>
          {index > 0 && ', '}
          {isWebLink(teacher.profileUrl) ? (
            <a
              href={teacher.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`View ${teacher.fullName}'s profile`}
              aria-label={`${teacher.fullName} (opens profile in a new tab)`}
              className="font-semibold text-[#3A5A78] underline decoration-dotted underline-offset-2 hover:text-[#263D55] hover:decoration-solid"
            >
            {teacher.fullName}
            </a>
            ) : (
              <span className="inline-flex items-center gap-2">
              {teacher.id && (
                <Avatar
                  userId={teacher.id}
                  name={teacher.fullName}
                  avatar={teacher.avatar}
                  size={26}
                />
              )}

              {isWebLink(teacher.profileUrl) ? (
                <a
                  href={teacher.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`View ${teacher.fullName}'s profile`}
                  className="font-semibold text-[#3A5A78] underline decoration-dotted underline-offset-2"
                >
                  {teacher.fullName}
                </a>
              ) : (
                teacher.fullName
              )}
            </span>
          )}
        </span>
      ))}
    </>
  );
}

// Routine rows carry plain names and (newer servers) the same people with links.
export function routineTeachers(row: {
  teachers: string[];
  teacherLinks?: TeacherLinkItem[];
}): TeacherLinkItem[] {
  return row.teacherLinks && row.teacherLinks.length > 0
    ? row.teacherLinks
    : row.teachers.map((fullName) => ({ fullName }));
}