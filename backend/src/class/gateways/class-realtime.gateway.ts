// backend/src/class/gateways/class-realtime.gateway.ts
//
// The live connection of the class area (namespace /class).
//   - Login: the same class_token cookie as every other request, checked on
//     connect (also the browser Origin, so another website cannot use a
//     visitor's cookie to open a connection), and again every minute, so a
//     device that was logged out is disconnected.
//   - Each person has a room "user:<id>"; other services send events there.
//   - Typing: "typing" {threadId, typing}. Only the other person of that
//     conversation gets it. Nothing is stored.
//   - Online status: "presence:query" {userIds}. Answered only for people who
//     share a conversation with the asker. Changes are pushed to the same
//     people ("presence" {userId, online}).

import { Logger, OnModuleDestroy } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { ObjectId } from 'mongodb';
import { Namespace, Socket } from 'socket.io';

import { CLASS_ALLOWED_ORIGINS, CLASS_COOKIE } from '../config/class.constants';
import { ClassDatabaseService } from '../database/class-database.service';
import { ClassAuthService } from '../services/class-auth.service';
import { ClassRealtimeService, userRoom } from '../services/class-realtime.service';
import { ClassSessionUser } from '../types/class.types';

const RECHECK_MS = 60 * 1000;
const THREAD_CACHE_MS = 5 * 60 * 1000;
const HEX = /^[a-f0-9]{24}$/;

interface SocketData {
  user?: ClassSessionUser;
  token?: string;
  // threadId -> the other person (checked once, kept for a few minutes)
  threads?: Map<string, { other: string; at: number }>;
  // typing events in the current window
  typing?: { count: number; since: number };
}

// Reads one cookie from the raw "Cookie" header.
export function readCookie(header: string | undefined, name: string): string {
  for (const part of String(header ?? '').split(';')) {
    const index = part.indexOf('=');

    if (index > 0 && part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return '';
      }
    }
  }

  return '';
}

@WebSocketGateway({
  namespace: '/class',
  cors: { origin: CLASS_ALLOWED_ORIGINS, credentials: true },
  // Nobody needs big messages here.
  maxHttpBufferSize: 10_000,
})
export class ClassRealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy
{
  @WebSocketServer()
  server!: Namespace;

  private readonly logger = new Logger(ClassRealtimeGateway.name);
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly auth: ClassAuthService,
    private readonly db: ClassDatabaseService,
    private readonly realtime: ClassRealtimeService,
  ) {}

  afterInit(server: Namespace) {
    this.realtime.attach(server);
    this.timer = setInterval(() => void this.recheck(), RECHECK_MS);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);

    this.realtime.attach(null);
  }

  /* ------------------------------------------------------------ connect */

  async handleConnection(socket: Socket) {
    const data = socket.data as SocketData;

    try {
      const origin = socket.handshake.headers.origin;

      // Browsers always send the Origin of the page that opens a connection.
      if (origin && !CLASS_ALLOWED_ORIGINS.includes(origin)) {
        throw new Error('origin');
      }

      const token = readCookie(socket.handshake.headers.cookie, CLASS_COOKIE);

      if (!token) throw new Error('no token');

      const user = await this.auth.authenticate(token);

      if (user.mustChangePassword) throw new Error('password change');

      data.user = user;
      data.token = token;
      data.threads = new Map();
    } catch {
      socket.emit('auth:error', { message: 'Please log in again.' });
      socket.disconnect(true);
      return;
    }

    // The socket may have closed while the login was checked.
    if (!socket.connected) return;

    await socket.join(userRoom(data.user!.id));

    const first = this.realtime.add(data.user!.id, socket.id);

    socket.emit('ready', { userId: data.user!.id });

    if (first) void this.announce(data.user!.id, true);
  }

  handleDisconnect(socket: Socket) {
    const user = (socket.data as SocketData).user;

    if (user && this.realtime.remove(user.id, socket.id)) {
      void this.announce(user.id, false);
    }
  }

  // Disconnects sockets whose login is over (logout, password change, disabled account).
  private async recheck() {
    for (const socket of this.server?.sockets?.values?.() ?? []) {
      const data = socket.data as SocketData;

      if (!data.token) continue;

      try {
        const user = await this.auth.authenticate(data.token);

        if (user.mustChangePassword) throw new Error('password change');
      } catch {
        socket.emit('auth:error', { message: 'Please log in again.' });
        socket.disconnect(true);
      }
    }
  }

  /* ----------------------------------------------------------- presence */

  // The people who share a conversation with this person.
  private async peersOf(userId: string): Promise<string[]> {
    const rows = await this.db
      .chatThreads()
      .find({ participants: new ObjectId(userId) })
      .limit(500)
      .toArray();

    const peers = new Set<string>();

    for (const row of rows) {
      for (const id of row.participants) {
        if (id.toHexString() !== userId) peers.add(id.toHexString());
      }
    }

    return [...peers];
  }

  private async announce(userId: string, online: boolean) {
    try {
      for (const peer of await this.peersOf(userId)) {
        this.realtime.toUser(peer, 'presence', { userId, online });
      }
    } catch (error) {
      this.logger.warn(`Presence update failed: ${error instanceof Error ? error.message : error}`);
    }
  }

  @SubscribeMessage('presence:query')
  async presence(@ConnectedSocket() socket: Socket, @MessageBody() body: { userIds?: unknown }) {
    const user = (socket.data as SocketData).user;

    if (!user) return { online: [] };

    const wanted = (Array.isArray(body?.userIds) ? body.userIds : [])
      .filter((id): id is string => typeof id === 'string' && HEX.test(id))
      .slice(0, 100);

    if (wanted.length === 0) return { online: [] };

    const peers = new Set(await this.peersOf(user.id));

    return { online: this.realtime.onlineOf(wanted.filter((id) => peers.has(id))) };
  }

  /* ------------------------------------------------------------- typing */

  private async otherOf(socket: Socket, threadId: string): Promise<string | null> {
    const data = socket.data as SocketData;
    const cached = data.threads?.get(threadId);

    if (cached && Date.now() - cached.at < THREAD_CACHE_MS) return cached.other;

    const thread = await this.db
      .chatThreads()
      .findOne({ _id: new ObjectId(threadId), participants: new ObjectId(data.user!.id) });

    if (!thread) return null;

    const other = thread.participants.find((p) => p.toHexString() !== data.user!.id)!.toHexString();

    data.threads?.set(threadId, { other, at: Date.now() });

    return other;
  }

  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() socket: Socket, @MessageBody() body: { threadId?: unknown; typing?: unknown }) {
    const data = socket.data as SocketData;

    if (!data.user || typeof body?.threadId !== 'string' || !HEX.test(body.threadId)) return;

    // At most 20 typing events in 10 seconds per connection.
    const now = Date.now();

    if (!data.typing || now - data.typing.since > 10_000) data.typing = { count: 0, since: now };

    if (++data.typing.count > 20) return;

    const other = await this.otherOf(socket, body.threadId);

    if (!other) return;

    this.realtime.toUser(other, 'typing', {
      threadId: body.threadId,
      userId: data.user.id,
      typing: body.typing === true,
    });
  }
}