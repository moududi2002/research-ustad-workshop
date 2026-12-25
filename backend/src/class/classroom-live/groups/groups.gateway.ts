// backend/src/class/classroom-live/groups/groups.gateway.ts
//
// Socket.IO namespace /classroom-live (shared with the other live gateways)
//   'grp:join'  { slug } → 'grp:shared' for everybody on the page
//   'grp:leave' { slug }
// A logged-in student also hears about the own group:
//   'grp:room' (form, members, pen) · 'grp:message' · 'grp:moved' (read the page again)
// The instructor's monitor gets 'grp:monitor' and reads the list again.

import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

import { CLASS_ALLOWED_ORIGINS } from '../../config/class.constants';
import { LiveAccessService } from '../live-access.service';
import { LiveEvents } from '../live-events';
import { findGroupActivity } from './groups.config';
import { GROUPS_EVENT, GroupsService, type GroupsEvent } from './groups.service';

const pageRoom = (slug: string) => `grp:${slug}`;
const groupRoom = (slug: string, groupId: string) => `grp-room:${slug}:${groupId}`;
const userRoom = (slug: string, userId: string) => `grp-user:${slug}:${userId}`;
const monitorRoom = (slug: string) => `grp-monitor:${slug}`;

@WebSocketGateway({
  cors: { origin: CLASS_ALLOWED_ORIGINS, credentials: true },
  transports: ['websocket', 'polling'],
  namespace: '/classroom-live',
  maxHttpBufferSize: 10_000,
})
export class GroupsGateway {
  private readonly logger = new Logger(GroupsGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly groups: GroupsService,
    private readonly access: LiveAccessService,
    events: LiveEvents,
  ) {
    events.on(GROUPS_EVENT, (e: GroupsEvent) => {
      this.onEvent(e).catch((err) => this.logger.error(`Broadcast failed for ${e.slug}`, err as Error));
    });
  }

  @SubscribeMessage('grp:join')
  async join(@MessageBody() body: { slug?: string }, @ConnectedSocket() client: Socket) {
    const slug = this.validSlug(body?.slug);
    await client.join(pageRoom(slug));

    const origin = client.handshake.headers.origin;
    const user =
      origin && !CLASS_ALLOWED_ORIGINS.includes(origin)
        ? null
        : await this.access.userFromCookie(client.handshake.headers.cookie);
    if (user) {
      const access = await this.groups.accessOf(slug, user);
      if (access.present) await client.join(monitorRoom(slug));
      if (access.take) {
        await client.join(userRoom(slug, user.id));
        const groupId = await this.groups.groupOf(slug, user.id);
        if (groupId) await client.join(groupRoom(slug, groupId));
      }
    }
    client.emit('grp:shared', await this.groups.sharedView(slug));
    return { joined: true };
  }

  @SubscribeMessage('grp:leave')
  async leave(@MessageBody() body: { slug?: string }, @ConnectedSocket() client: Socket) {
    const slug = this.validSlug(body?.slug);
    for (const room of client.rooms) {
      if (room === pageRoom(slug) || room === monitorRoom(slug) || room.startsWith(`grp-room:${slug}:`) || room.startsWith(`grp-user:${slug}:`)) {
        await client.leave(room);
      }
    }
    return { left: true };
  }

  private async onEvent(e: GroupsEvent) {
    if (e.type === 'shared') {
      this.server.to(pageRoom(e.slug)).emit('grp:shared', await this.groups.sharedView(e.slug));
      this.server.to(monitorRoom(e.slug)).emit('grp:monitor', { slug: e.slug });
    } else if (e.type === 'room') {
      const room = await this.groups.roomView(e.slug, e.groupId);
      if (room) this.server.to(groupRoom(e.slug, e.groupId)).emit('grp:room', { slug: e.slug, room });
    } else if (e.type === 'message') {
      this.server.to(groupRoom(e.slug, e.groupId)).emit('grp:message', { slug: e.slug, groupId: e.groupId, message: e.message });
      this.server.to(monitorRoom(e.slug)).emit('grp:monitor-message', { slug: e.slug, groupId: e.groupId });
    } else {
      const sockets = await this.server.in(userRoom(e.slug, e.userId)).fetchSockets();
      for (const s of sockets) {
        for (const room of s.rooms) if (room.startsWith(`grp-room:${e.slug}:`)) s.leave(room);
        if (e.groupId) s.join(groupRoom(e.slug, e.groupId));
      }
      this.server.to(userRoom(e.slug, e.userId)).emit('grp:moved', { slug: e.slug });
    }
  }

  private validSlug(slug?: string): string {
    const s = slug?.trim();
    if (!s || !findGroupActivity(s)) throw new WsException('Unknown activity');
    return s;
  }
}
