// backend/src/class/auth/site-admin.guard.ts
//
// Lets an admin of the main website (researchustad.org) in. The LMS does not
// know those accounts, so the login token is shown to the main website's own
// API, which answers who it belongs to. No shared secret is needed.
//
//   RESEARCH_USTAD_API_URL  default https://api.researchustad.org/api/v1

import { createHash } from 'crypto';

import {
  BadGatewayException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { throttle } from '../utils/rate-limit';

const REMEMBER_MS = 60_000;
const TIMEOUT_MS = 10_000;

@Injectable()
export class SiteAdminGuard implements CanActivate {
  // Hash of a token that was accepted -> until when.
  private readonly accepted = new Map<string, number>();

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header = String(request.headers?.authorization || '');
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

    if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 4000) {
      throw new UnauthorizedException('Please log in on the main website.');
    }

    const key = createHash('sha256').update(token).digest('hex');
    const now = Date.now();

    for (const [hash, until] of this.accepted) {
      if (until <= now) this.accepted.delete(hash);
    }

    if (this.accepted.has(key)) return true;

    throttle(`site-admin:${request.ip}`, 60, 60_000);

    const role = await this.roleOf(token);

    if (!role) throw new UnauthorizedException('Please log in on the main website.');

    if (role !== 'admin' && role !== 'superAdmin') {
      throw new ForbiddenException('Only an admin of the main website can do this.');
    }

    this.accepted.set(key, now + REMEMBER_MS);

    return true;
  }

  private async roleOf(token: string): Promise<string | null> {
    const base = (process.env.RESEARCH_USTAD_API_URL || 'https://api.researchustad.org/api/v1')
      .trim()
      .replace(/\/+$/, '');
    const api = /\/api\/v1$/i.test(base) ? base : `${base}/api/v1`;

    try {
      const response = await fetch(`${api}/users/me`, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      if (response.status === 401 || response.status === 403) return null;

      const body: any = await response.json();

      // A wrong or expired token can also come back as a 500 with a JWT message.
      return response.ok && typeof body?.data?.role === 'string' ? body.data.role : null;
    } catch {
      throw new BadGatewayException('The main website did not answer. Try again.');
    }
  }
}
