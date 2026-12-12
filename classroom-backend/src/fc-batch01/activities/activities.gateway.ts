// backend/src/fc-batch01/activities/activities.gateway.ts
//
// Socket.IO namespace /fc-batch01 (shared with the ice-breaker gateway)
//   'act:join'       { slug }        → 'act:state'
//   'act:admin-join' { slug, token } → 'act:admin-state'
//   'act:leave'      { slug }

import { Logger } from '@nestjs/common';
import { ClassroomAccessService } from '../access/classroom-access.service';
import { OnEvent } from '@nestjs/event-emitter';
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
import { findActivityDefinition } from './activities.definition';

const publicRoom = (slug: string) => `act:${slug}`;
const adminRoom = (slug: string) => `act-admin:${slug}`;

@WebSocketGateway({
  cors: { origin: true, credentials: true },
  transports: ['websocket', 'polling'],
  namespace: '/fc-batch01',
})
export class ActivitiesGateway {
  private readonly logger = new Logger(ActivitiesGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly service: ActivitiesService,
    private readonly access: ClassroomAccessService,
  ) {}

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
    // Old admin token (Bearer) or the LMS login cookie sent with the socket.
    const who = await this.access.resolve({
      bearer: body?.token && body.token !== 'lms-session' ? body.token : undefined,
      cookie: client.handshake.headers.cookie,
    });
    if (!this.access.allows(who, 'activities', slug, 'admin')) {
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

  @OnEvent(ACTIVITY_CHANGED)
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
    if (!s || !findActivityDefinition(s)) throw new WsException('Unknown activity');
    return s;
  }
}
