// backend/src/class/services/class-team-members.service.ts
//
// The Research Ustad team (https://researchustad.org/team-members) lives in
// the main website's backend. This service only READS it through its public
// API, so an Admin / Teacher can be created from an existing team member.
//
//   RESEARCH_USTAD_API_URL   default https://api.researchustad.org/api/v1
//   RESEARCH_USTAD_SITE_URL  default https://researchustad.org
//
// The main site's API lives under /api/v1. If the address in the .env has no
// /api/v1, it is tried with /api/v1 added as well, so both forms work.
//
// The profile page of a member is  <site>/team-members/<member _id>.

import * as http from 'http';
import * as https from 'https';

import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';

import { ClassDatabaseService } from '../database/class-database.service';

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  designation: string;
  image: string | null;
  phone: string | null;
  profileUrl: string;
}

const CACHE_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 10000;
const MAX_BYTES = 20 * 1024 * 1024;

const text = (value: unknown, max = 200): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const imageUrl = (value: unknown): string | null => {
  const v = text(value, 500);

  return /^https?:\/\//i.test(v) ? v : null;
};

@Injectable()
export class ClassTeamMembersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ClassTeamMembersService.name);

  private cache?: { at: number; members: TeamMember[] };

  constructor(private readonly db: ClassDatabaseService) {}

  private syncTimer?: NodeJS.Timeout;

  // Pictures of everybody who is on the team page are copied to their LMS
  // account in the background, so they show for every viewer (chat, lists)
  // and not only after the person opens his own profile.
  onModuleInit() {
    setTimeout(() => void this.syncPhotos(), 15_000).unref();
    this.syncTimer = setInterval(() => void this.syncPhotos(), 30 * 60_000);
    this.syncTimer.unref();
  }

  onModuleDestroy() {
    if (this.syncTimer) clearInterval(this.syncTimer);
  }

  async syncPhotos(): Promise<number> {
    try {
      const { members } = await this.load(true);
      const byId = new Map(members.map((m) => [m.id, m]));
      const byEmail = new Map(members.map((m) => [m.email, m]));

      const users = await this.db
        .users()
        .find(
          { role: { $ne: 'student' } },
          { projection: { emailNormalized: 1, teamMemberId: 1, photoUrl: 1, avatarV: 1 } },
        )
        .toArray();

      let changed = 0;

      for (const user of users) {
        if (user.avatarV) continue; // own upload always wins

        const member =
          (user.teamMemberId && byId.get(user.teamMemberId)) ||
          byEmail.get(user.emailNormalized);

        if (!member?.image || member.image === user.photoUrl) continue;

        await this.db
          .users()
          .updateOne({ _id: user._id }, { $set: { photoUrl: member.image, photoChecked: true } });
        changed += 1;
      }

      return changed;
    } catch (error) {
      this.logger.warn(
        `Team photo sync failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return 0;
    }
  }

  // Which addresses to try, best first. The one that worked is remembered.
  private working?: string;

  private endpoints(): string[] {
    const base = (process.env.RESEARCH_USTAD_API_URL || 'https://api.researchustad.org/api/v1')
      .trim()
      .replace(/\/+$/, '');

    const list = [`${base}/users/research-members`];

    if (!/\/api\/v1$/i.test(base)) list.push(`${base}/api/v1/users/research-members`);

    if (this.working && list.includes(this.working)) {
      return [this.working, ...list.filter((x) => x !== this.working)];
    }

    return list;
  }

  private siteUrl(): string {
    return (process.env.RESEARCH_USTAD_SITE_URL || 'https://researchustad.org').replace(/\/$/, '');
  }

  // Overridden in tests. Uses the built-in http / https modules, so it works
  // on every Node version (no dependency on a global fetch).
  protected fetchJson(url: string, redirects = 3): Promise<any> {
    return new Promise((resolve, reject) => {
      let target: URL;

      try {
        target = new URL(url);
      } catch {
        reject(new Error('Invalid address'));
        return;
      }

      const client = target.protocol === 'http:' ? http : https;

      const request = client.get(
        target,
        {
          headers: {
            Accept: 'application/json',
            'User-Agent': 'ResearchUstad-LMS/1.0',
          },
          timeout: TIMEOUT_MS,
        },
        (response) => {
          const status = response.statusCode ?? 0;

          if (status >= 300 && status < 400 && response.headers.location && redirects > 0) {
            response.resume();
            this.fetchJson(new URL(response.headers.location, target).toString(), redirects - 1)
              .then(resolve, reject);
            return;
          }

          if (status < 200 || status >= 300) {
            response.resume();
            reject(new Error(`HTTP ${status}`));
            return;
          }

          const chunks: Buffer[] = [];
          let size = 0;

          response.on('data', (chunk: Buffer) => {
            size += chunk.length;

            if (size > MAX_BYTES) {
              request.destroy(new Error('Response too large'));
              return;
            }

            chunks.push(chunk);
          });

          response.on('end', () => {
            try {
              resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
            } catch {
              reject(new Error('The answer was not JSON'));
            }
          });

          response.on('error', reject);
        },
      );

      request.on('timeout', () => request.destroy(new Error('Timed out')));
      request.on('error', reject);
    });
  }

  private async load(force: boolean): Promise<{ members: TeamMember[]; stale: boolean }> {
    if (!force && this.cache && Date.now() - this.cache.at < CACHE_MS) {
      return { members: this.cache.members, stale: false };
    }

    const problems: string[] = [];

    try {
      let body: any;

      for (const url of this.endpoints()) {
        try {
          body = await this.fetchJson(url);

          // The right address answers with { success, data: [...] }.
          if (!Array.isArray(body?.data)) {
            throw new Error('Unexpected answer (no data list)');
          }

          this.working = url;
          break;
        } catch (error) {
          body = undefined;
          problems.push(`${url} -> ${error instanceof Error ? error.message : String(error)}`);
        }
      }

      if (body === undefined) throw new Error(problems.join(' | '));

      const rows: any[] = body.data;
      const site = this.siteUrl();
      const seen = new Set<string>();
      const members: TeamMember[] = [];

      for (const row of rows) {
        const id = text(row?._id, 40);
        const email = text(row?.email, 254).toLowerCase();

        if (!/^[a-f0-9]{24}$/i.test(id) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
        if (row?.isDeleted === true || row?.status === 'blocked') continue;
        if (row?.role === 'superAdmin') continue;
        if (seen.has(email)) continue;

        seen.add(email);

        const phone = text(row?.contactNo, 20);

        members.push({
          id,
          fullName: text(row?.fullName, 100),
          email,
          designation: text(row?.designation, 100),
          image: imageUrl(row?.image),
          phone: /^[0-9+\-\s]{6,20}$/.test(phone) ? phone : null,
          profileUrl: `${site}/team-members/${id}`,
        });
      }

      this.cache = { at: Date.now(), members: members.filter((m) => m.fullName.length >= 2) };

      return { members: this.cache.members, stale: false };
    } catch (error) {
      this.logger.warn(
        `Team members could not be loaded: ${error instanceof Error ? error.message : String(error)}`,
      );

      // An older copy is better than nothing.
      if (this.cache) return { members: this.cache.members, stale: true };

      // Short reason for the screen (no secrets: only the address and status).
      const reason = problems.length ? ` (${problems[problems.length - 1]})` : '';

      throw new BadGatewayException(
        `Could not load the team members right now${reason}. Try again, or use "Create new user".`,
      );
    }
  }

  // For the picker: members, and whether each one already has an LMS account.
  async list(search?: string, refresh = false) {
    const { members, stale } = await this.load(refresh);

    const emails = members.map((m) => m.email);
    const existing = emails.length
      ? await this.db
          .users()
          .find({ emailNormalized: { $in: emails } }, { projection: { emailNormalized: 1, role: 1 } })
          .toArray()
      : [];

    const roleByEmail = new Map(existing.map((u) => [u.emailNormalized, u.role]));
    const query = String(search || '').trim().toLowerCase().slice(0, 80);

    const rows = members
      .filter(
        (m) =>
          !query ||
          m.fullName.toLowerCase().includes(query) ||
          m.email.includes(query) ||
          m.designation.toLowerCase().includes(query),
      )
      .map((m) => ({
        ...m,
        existingRole: roleByEmail.get(m.email) ?? null,
      }));

    return { rows, total: members.length, stale };
  }

  // Never trusts name / email sent by the browser: the member is looked up
  // again from the main site by id.
  async get(id: string): Promise<TeamMember> {
    let { members } = await this.load(false);
    let member = members.find((m) => m.id === id);

    if (!member) {
      ({ members } = await this.load(true));
      member = members.find((m) => m.id === id);
    }

    if (!member) throw new NotFoundException('Team member not found.');

    return member;
  }
}