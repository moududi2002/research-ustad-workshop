// backend/src/class/classroom-live/live-access.guard.ts
//
// Presenter / admin routes of the live classroom:
//   /api/classroom/<icebreaker|activities>[/<slug>[/<action>…]]
// LMS login (class_token cookie), requests that change something must come
// from our own site, then LiveAccessService decides per slug and action.

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';

import { CLASS_ALLOWED_ORIGINS, CLASS_COOKIE } from '../config/class.constants';
import { ClassAuthService } from '../services/class-auth.service';
import { LiveAccessService, type LiveKind } from './live-access.service';

@Injectable()
export class LiveAccessGuard implements CanActivate {
  constructor(
    private readonly auth: ClassAuthService,
    private readonly access: LiveAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();

    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.headers.origin;
      if (origin && !CLASS_ALLOWED_ORIGINS.includes(origin)) {
        throw new ForbiddenException('Invalid request origin.');
      }
    }

    const token = (req as any).cookies?.[CLASS_COOKIE];
    if (!token) throw new UnauthorizedException('Please log in.');
    const user = await this.auth.authenticate(token);
    if (user.mustChangePassword) throw new ForbiddenException('Please change your temporary password first.');

    // .../classroom/<kind>/<slug>/<action>
    const parts = req.path.split('/').filter(Boolean);
    const at = parts.indexOf('classroom');
    const kind: LiveKind = parts[at + 1] === 'icebreaker' ? 'icebreaker' : 'activities';
    const slug = parts[at + 2];

    if (!slug) {
      if (this.access.isAdmin(user)) return true;
      throw new ForbiddenException('Not allowed.');
    }

    // GET :slug/admin -> 'admin'; POST :slug/start -> 'start';
    // DELETE :slug/responses/:id, POST :slug/responses/:id/restore -> 'responses'
    const action = parts[at + 3] ?? '';
    if (!(await this.access.allows(user, kind, decodeURIComponent(slug), action))) {
      throw new ForbiddenException('Not allowed for this class.');
    }
    return true;
  }
}
