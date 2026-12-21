// backend/src/class/classroom-live/activities/activities.gateway.ts
//
// Socket.IO namespace /classroom-live (shared with the ice-breaker gateway)
//   'act:join'       { slug }        → 'act:state'
//   'act:admin-join' { slug, token } → 'act:admin-state'
//   'act:leave'      { slug }

import { Logger } from '@nestjs/common';
import { CLASS_ALLOWED_ORIGINS } from '../../config/class.constants';
import { LiveAccessService } from '../live-access.service';
import { LiveEvents } from '../live-events';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { ACTIVITY_CHANGED, ActivitiesService, type ActivityChangedEvent } from './activities.service';
import { findLiveActivity } from '../live-registry';

const publicRoom = (slug: string) => `act:${slug}`;
const adminRoom = (slug: string) => `act-admin:${slug}`;

@WebSocketGateway({
  cors: { origin: CLASS_ALLOWED_ORIGINS, credentials: true },
  transports: ['websocket', 'polling'],
  namespace: '/classroom-live',
  maxHttpBufferSize: 10_000,
})
export class ActivitiesGateway {
  private readonly logger = new Logger(ActivitiesGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly service: ActivitiesService,
    private readonly access: LiveAccessService,
    events: LiveEvents,
  ) {
    events.on(ACTIVITY_CHANGED, (e: ActivityChangedEvent) => void this.onChanged(e));
  }

  @SubscribeMessage('act:join')
  async join(@MessageBody() body: { slug?: string }, @ConnectedSocket() client: Socket) {
    const slug = this.validSlug(body?.slug);
    await client.join(publicRoom(slug));
    client.emit('act:state', await this.service.publicView(slug));
    return { joined: true };
  }

  @SubscribeMessage('act:admin-join')
  async adminJoin(
    @MessageBody() body: { slug?: string; token?: string },
    @ConnectedSocket() client: Socket,
  ) {
    const slug = this.validSlug(body?.slug);
    // The LMS login cookie sent with the socket (same site).
    const origin = client.handshake.headers.origin;
    const who =
      origin && !CLASS_ALLOWED_ORIGINS.includes(origin)
        ? null
        : await this.access.userFromCookie(client.handshake.headers.cookie);
    if (!(await this.access.allows(who, 'activities', slug, 'admin'))) {
      client.emit('act:admin-denied', { slug });
      return { joined: false };
    }
    await client.join(adminRoom(slug));
    client.emit('act:admin-state', await this.service.adminView(slug));
    return { joined: true };
  }

  @SubscribeMessage('act:leave')
  async leave(@MessageBody() body: { slug?: string }, @ConnectedSocket() client: Socket) {
    const slug = this.validSlug(body?.slug);
    await client.leave(publicRoom(slug));
    await client.leave(adminRoom(slug));
    return { left: true };
  }

  async onChanged({ slug }: ActivityChangedEvent) {
    try {
      const [pub, admin] = await Promise.all([
        this.service.publicView(slug),
        this.service.adminView(slug),
      ]);
      this.server.to(publicRoom(slug)).emit('act:state', pub);
      this.server.to(adminRoom(slug)).emit('act:admin-state', admin);
    } catch (err) {
      this.logger.error(`Broadcast failed for ${slug}`, err as Error);
    }
  }

  private validSlug(slug?: string): string {
    const s = slug?.trim();
    if (!s || !findLiveActivity(s)) throw new WsException('Unknown activity');
    return s;
  }
}
