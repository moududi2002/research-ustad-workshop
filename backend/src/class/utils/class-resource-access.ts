// backend/src/class/utils/class-resource-access.ts
//
// Who may see / change / comment on a resource. One place, used by the
// resources service and by the file download check.
//
//  * Teacher's own resource: the teacher and every Admin control it
//    (draft too). Other teachers have no control; only the Admin sees the
//    name of the teacher.
//  * Admin's resource: nobody changes it except Admin / Super Admin. A
//    teacher sees it only when it is published, meant for teachers
//    (audience all / teachers) and in the batch course or in one of his own
//    classes. He may comment on it.
//  * A draft is private to its maker (and to the Admin when a teacher made
//    it). An Admin's draft is seen only by that Admin and by Super Admin.

import { ClassResource } from '../types/class-academic.types';
import { ClassSessionUser } from '../types/class.types';

export type CreatorRole = 'teacher' | 'admin';

export interface ResourceAccess {
  see: boolean;
  edit: boolean;
  comment: boolean;
}

const NONE: ResourceAccess = { see: false, edit: false, comment: false };

export function resourceAccess(
  user: ClassSessionUser,
  mine: Set<string> | 'all',
  resource: ClassResource,
  creatorRole: CreatorRole,
): ResourceAccess {
  const self = resource.createdBy === user.id;
  const published = resource.status === 'published';

  if (user.role === 'admin' || user.role === 'super_admin') {
    if (creatorRole === 'admin' && !published && !self && user.role !== 'super_admin') {
      return NONE;
    }

    return { see: true, edit: true, comment: true };
  }

  if (user.role !== 'teacher') return NONE;

  if (creatorRole === 'teacher' && self) return { see: true, edit: true, comment: false };

  if (!published) return NONE;
  if ((resource.audience ?? 'all') === 'students') return NONE;

  // Course resources: teachers of the batch. Class resources: that class's teachers.
  const inScope =
    !resource.sessionId || (mine !== 'all' && mine.has(resource.sessionId.toHexString()));

  if (!inScope) return NONE;

  return { see: true, edit: false, comment: creatorRole === 'admin' };
}

// A student sees a resource only when it is published and meant for students.
export function studentMaySee(resource: ClassResource) {
  return (
    resource.status === 'published' &&
    (resource.audience ?? 'all') !== 'teachers' &&
    !resource.isPresentation
  );
}

// … and it is released, and its video is ready.
export function studentCanOpenNow(resource: ClassResource, now = new Date()) {
  return (
    studentMaySee(resource) &&
    (!resource.releaseAt || resource.releaseAt.getTime() <= now.getTime()) &&
    (resource.type !== 'mux' || resource.muxStatus === 'ready')
  );
}