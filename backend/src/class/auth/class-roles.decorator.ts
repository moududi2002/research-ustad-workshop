// backend/src/class/auth/class-roles.decorator.ts

import { SetMetadata } from '@nestjs/common';
import { ClassRole } from '../config/class.constants';
import { ClassPermission } from '../config/class.permissions';

export const CLASS_ROLES_KEY = 'class_roles';
export const CLASS_PERMISSIONS_KEY = 'class_permissions';
export const CLASS_ALLOW_PASSWORD_CHANGE_KEY = 'class_allow_password_change';

// Usage: @ClassRoles('admin', 'super_admin') together with @UseGuards(ClassAuthGuard)
export const ClassRoles = (...roles: ClassRole[]) =>
  SetMetadata(CLASS_ROLES_KEY, roles);

// Usage: @ClassPermissions('courses.manage'). Super Admin always passes.
// All listed permissions are required.
export const ClassPermissions = (...permissions: ClassPermission[]) =>
  SetMetadata(CLASS_PERMISSIONS_KEY, permissions);

// Endpoints a user with a temporary password may still call
// (change password, who am I).
export const AllowPasswordChange = () =>
  SetMetadata(CLASS_ALLOW_PASSWORD_CHANGE_KEY, true);