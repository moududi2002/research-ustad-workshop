// backend/src/class/services/class-team-members.service.ts
//
// The Research Ustad team (https://researchustad.org/team-members) lives in
// the main website's backend. This service only READS it through its public
// API, so an Admin / Teacher can be created from an existing team member.
//
//   RESEARCH_USTAD_API_URL   default https://api.researchustad.org
//   RESEARCH_USTAD_SITE_URL  default https://researchustad.org
//
// The profile page of a member is  <site>/team-members/<member _id>.

import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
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
const TIMEOUT_MS = 8000;

const text = (value: unknown, max = 200): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const imageUrl = (value: unknown): string | null => {
  const v = text(value, 500);

  return /^https?:\/\//i.test(v) ? v : null;
};

@Injectable()
export class ClassTeamMembersService {
  private readonly logger = new Logger(ClassTeamMembersService.name);

  private cache?: { at: number; members: TeamMember[] };

  constructor(private readonly db: ClassDatabaseService) {}

  private apiUrl(): string {
    return (process.env.RESEARCH_USTAD_API_URL || 'https://api.researchustad.org').replace(/\/$/, '');
  }

  private siteUrl(): string {
    return (process.env.RESEARCH_USTAD_SITE_URL || 'https://researchustad.org').replace(/\/$/, '');
  }

  // Overridden in tests.
  protected async fetchJson(url: string): Promise<any> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  private async load(force: boolean): Promise<{ members: TeamMember[]; stale: boolean }> {
    if (!force && this.cache && Date.now() - this.cache.at < CACHE_MS) {
      return { members: this.cache.members, stale: false };
    }

    try {
      const body = await this.fetchJson(`${this.apiUrl()}/users/research-members`);
      const rows: any[] = Array.isArray(body?.data) ? body.data : [];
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

      throw new BadGatewayException(
        'Could not load the team members right now. Try again, or use "Create new user".',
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