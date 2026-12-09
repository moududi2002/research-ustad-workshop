// backend/src/class/auth/class-auth.guard.ts

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import {
  CLASS_ALLOWED_ORIGINS,
  CLASS_COOKIE,
  ClassRole,
} from '../config/class.constants';
import { ClassAuthService } from '../services/class-auth.service';
import {
  CLASS_ALLOW_PASSWORD_CHANGE_KEY,
  CLASS_PERMISSIONS_KEY,
  CLASS_ROLES_KEY,
} from './class-roles.decorator';

/**
 * Authenticates the class_token cookie, loads the user and checks
 *   - the roles given with @ClassRoles(...)
 *   - the permissions given with @ClassPermissions(...)
 *   - a pending password change (only @AllowPasswordChange routes pass)
 * The user is available as req.classUser in controllers.
 */
@Injectable()
export class ClassAuthGuard implements CanActivate {
  constructor(
    private readonly auth: ClassAuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const header = String(request.headers?.authorization || '');
    const token =
      request.cookies?.[CLASS_COOKIE] ||
      (header.startsWith('Bearer ') ? header.slice(7) : '');

    if (!token) {
      throw new UnauthorizedException('Please log in.');
    }

    // Cookie-authenticated changes must come from our own frontend.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const origin = request.headers?.origin;

      if (origin && !CLASS_ALLOWED_ORIGINS.includes(origin)) {
        throw new ForbiddenException('Invalid request origin.');
      }
    }

    const user = await this.auth.authenticate(token);

    const targets = [context.getHandler(), context.getClass()];

    // Temporary password: only the change-password routes are allowed.
    const allowPasswordChange = this.reflector.getAllAndOverride<boolean>(
      CLASS_ALLOW_PASSWORD_CHANGE_KEY,
      targets,
    );

    if (user.mustChangePassword && !allowPasswordChange) {
      throw new ForbiddenException({
        code: 'PASSWORD_CHANGE_REQUIRED',
        message: 'Please change your temporary password first.',
      });
    }

    const roles = this.reflector.getAllAndOverride<ClassRole[]>(
      CLASS_ROLES_KEY,
      targets,
    );

    if (roles?.length && !roles.includes(user.role)) {
      throw new ForbiddenException(
        'You do not have access to this resource.',
      );
    }

    const required = this.reflector.getAllAndOverride<string[]>(
      CLASS_PERMISSIONS_KEY,
      targets,
    );

    if (
      required?.length &&
      user.role !== 'super_admin' &&
      !required.every((permission) => user.permissions.includes(permission))
    ) {
      throw new ForbiddenException(
        'You do not have permission to do this.',
      );
    }

    request.classUser = user;

    return true;
  }
}