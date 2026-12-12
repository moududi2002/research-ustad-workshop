// classroom-backend/src/fc-batch01/access/classroom-access.guard.ts
//
// Replaces the admin-only JWT guard on the Batch-01 activity and
// ice-breaker admin routes. Route shape: /api/fc-batch01/<kind>/<slug>/<action>

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { ClassroomAccessService } from './classroom-access.service';

@Injectable()
export class ClassroomAccessGuard implements CanActivate {
  constructor(
    private readonly access: ClassroomAccessService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const header = String(req.headers.authorization || '');
    const bearer = header.startsWith('Bearer ') ? header.slice(7) : undefined;
    const cookie = req.headers.cookie;

    // Cookie-authenticated changes must come from our own site.
    if (!bearer && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.headers.origin;
      const allowed = this.config.get<string[]>('corsOrigins') ?? [];
      if (origin && allowed.length > 0 && !allowed.includes(origin)) {
        throw new ForbiddenException('Invalid request origin.');
      }
    }

    const who = await this.access.resolve({ bearer, cookie });
    if (!who) throw new UnauthorizedException('Please log in.');

    // /api/fc-batch01/<kind>/<slug>[/<action>...]
    const parts = req.path.split('/').filter(Boolean);
    const at = parts.indexOf('fc-batch01');
    const kind = parts[at + 1] === 'icebreaker' ? 'icebreaker' : 'activities';
    const slug = parts[at + 2];

    // Lists (no slug) are admin only.
    if (!slug) {
      if (who.role === 'admin') return true;
      throw new ForbiddenException('Not allowed.');
    }

    // GET :slug/admin -> 'admin'; POST :slug/start -> 'start';
    // DELETE :slug/responses/:id, POST :slug/responses/:id/restore -> 'responses'
    const action = parts[at + 3] ?? '';
    if (!this.access.allows(who, kind, decodeURIComponent(slug), action)) {
      throw new ForbiddenException('Not allowed for this class.');
    }
    return true;
  }
}
