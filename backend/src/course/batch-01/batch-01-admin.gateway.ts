// backend/src/course/batch-01/batch-01-admin.gateway.ts

import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { ChangeStream } from 'mongodb';
import { Namespace, Socket } from 'socket.io';

import { AuthService } from '../../auth/auth.service';
import { Batch01DatabaseService } from './database/batch-01-database.service';

const ADMIN_ROOM = 'batch01-admin-authorized';

const ALLOWED_ORIGINS = [
  'https://workshop.researchustad.org',
  'http://localhost:3000',
  'http://localhost:3003',
];

/**
 * Live updates for /admin/batch-01/participants.
 *
 * Instead of calling notifyChange() after each of the ~25 places that write to
 * batch_01_registrations (register, coupon, payment, IPN, confirm, email/SMS
 * status, admin actions ...), this gateway watches the collection with a
 * MongoDB change stream. Any write, from any code path, reaches the browser.
 * (Change streams need a replica set; the confirm flow already uses
 * transactions, so the database is one.)
 */
@WebSocketGateway({
  namespace: '/batch-01-admin',
  cors: { origin: ALLOWED_ORIGINS, credentials: true },
})
export class Batch01AdminGateway
  implements OnGatewayConnection, OnModuleInit, OnModuleDestroy
{
  @WebSocketServer()
  server!: Namespace;

  private readonly logger = new Logger(Batch01AdminGateway.name);

  private stream?: ChangeStream;
  private stopped = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private emitTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly jwtService: JwtService,
    private readonly authService: AuthService,
    private readonly database: Batch01DatabaseService,
  ) {}

  /* ------------------------------------------------------------ lifecycle */

  onModuleInit() {
    // Do not block application start-up if the database is slow.
    void this.startWatching();
  }

  onModuleDestroy() {
    this.stopped = true;

    if (this.retryTimer) clearTimeout(this.retryTimer);
    if (this.emitTimer) clearTimeout(this.emitTimer);

    void this.stream?.close().catch(() => undefined);
  }

  private async startWatching() {
    if (this.stopped) return;

    try {
      // Nest runs onModuleInit hooks in parallel, so wait for the connection.
      await this.database.ready();

      if (this.stopped) return;

      const stream = this.database
        .getDb()
        .collection('batch_01_registrations')
        .watch([]);

      this.stream = stream;

      stream.on('change', () => this.notifyChange());

      stream.on('error', (error) => {
        this.logger.warn(`Change stream error: ${error?.message || error}`);
        this.restartWatching();
      });

      stream.on('close', () => this.restartWatching());

      this.logger.log('Watching batch_01_registrations for live updates');
    } catch (error) {
      this.logger.warn(
        `Unable to watch batch_01_registrations: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      this.restartWatching();
    }
  }

  private restartWatching() {
    if (this.stopped || this.retryTimer) return;

    const old = this.stream;
    this.stream = undefined;
    void old?.close().catch(() => undefined);

    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.startWatching();
    }, 5000);
  }

  /* --------------------------------------------------------------- sockets */

  private readCookie(header: string, name: string): string | null {
    const entry = header
      .split(';')
      .map((item) => item.trim())
      .find((item) => item.startsWith(`${name}=`));

    if (!entry) return null;

    try {
      return decodeURIComponent(entry.slice(name.length + 1));
    } catch {
      return null;
    }
  }

  async handleConnection(client: Socket) {
    try {
      const origin = client.handshake.headers.origin;

      if (!origin || !ALLOWED_ORIGINS.includes(origin)) {
        client.disconnect(true);
        return;
      }

      const token = this.readCookie(
        String(client.handshake.headers.cookie || ''),
        'access_token',
      );

      if (!token) {
        client.disconnect(true);
        return;
      }

      const payload = await this.jwtService.verifyAsync<{ sub: string }>(token);

      if (!payload?.sub) {
        client.disconnect(true);
        return;
      }

      const admin = await this.authService.findById(payload.sub);

      if (!admin || !admin.isActive) {
        client.disconnect(true);
        return;
      }

      await client.join(ADMIN_ROOM);

      // Tell the browser only after authentication and room membership.
      client.emit('batch01:ready', { authenticated: true });
    } catch {
      client.disconnect(true);
    }
  }

  /**
   * Tell every authenticated admin tab to refresh. Bursts of writes (for
   * example payment + email + SMS status) are merged into one event.
   * You may also call this manually from a service if you ever need to.
   */
  notifyChange() {
    if (!this.server || this.emitTimer) return;

    this.emitTimer = setTimeout(() => {
      this.emitTimer = null;
      this.server?.to(ADMIN_ROOM).emit('batch01:changed', { at: Date.now() });
    }, 150);
  }
}