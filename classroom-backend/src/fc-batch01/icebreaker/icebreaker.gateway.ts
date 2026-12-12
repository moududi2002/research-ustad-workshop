// backend/src/fc-batch01/icebreaker/icebreaker.gateway.ts
//
// Socket.IO namespace /fc-batch01
//   client → 'ib:join'        { slug }          → receives 'ib:state' (percentages only)
//   client → 'ib:admin-join'  { slug, token }   → receives 'ib:admin-state' (with counts)
//   client → 'ib:leave'       { slug }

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
import {
  ICEBREAKER_CHANGED,
  IcebreakerService,
  type IcebreakerChangedEvent,
} from './icebreaker.service';
import { findIcebreakerDefinition } from './icebreaker.definition';

const publicRoom = (slug: string) => `ib:${slug}`;
const adminRoom = (slug: string) => `ib-admin:${slug}`;

@WebSocketGateway({
  cors: { origin: true, credentials: true },
  transports: ['websocket', 'polling'],
  namespace: '/fc-batch01',
})
export class IcebreakerGateway {
  private readonly logger = new Logger(IcebreakerGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly service: IcebreakerService,
    private readonly access: ClassroomAccessService,
  ) {}

  @SubscribeMessage('ib:join')
  async join(@MessageBody() body: { slug?: string }, @ConnectedSocket() client: Socket) {
    const slug = this.validSlug(body?.slug);
    await client.join(publicRoom(slug));
    client.emit('ib:state', await this.service.publicView(slug));
    return { joined: true };
  }

  @SubscribeMessage('ib:admin-join')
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
    if (!this.access.allows(who, 'icebreaker', slug, 'admin')) {
      client.emit('ib:admin-denied', { slug });
      return { joined: false };
    }
    await client.join(adminRoom(slug));
    client.emit('ib:admin-state', await this.service.adminView(slug));
    return { joined: true };
  }

  @SubscribeMessage('ib:leave')
  async leave(@MessageBody() body: { slug?: string }, @ConnectedSocket() client: Socket) {
    const slug = this.validSlug(body?.slug);
    await client.leave(publicRoom(slug));
    await client.leave(adminRoom(slug));
    return { left: true };
  }

  @OnEvent(ICEBREAKER_CHANGED)
  async onChanged({ slug }: IcebreakerChangedEvent) {
    try {
      const [pub, admin] = await Promise.all([
        this.service.publicView(slug),
        this.service.adminView(slug),
      ]);
      this.server.to(publicRoom(slug)).emit('ib:state', pub);
      this.server.to(adminRoom(slug)).emit('ib:admin-state', admin);
    } catch (err) {
      this.logger.error(`Broadcast failed for ${slug}`, err as Error);
    }
  }

  private validSlug(slug?: string): string {
    const s = slug?.trim();
    if (!s || !findIcebreakerDefinition(s)) throw new WsException('Unknown ice-breaker');
    return s;
  }
}
