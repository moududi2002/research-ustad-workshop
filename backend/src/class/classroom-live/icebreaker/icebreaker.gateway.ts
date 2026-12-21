// backend/src/class/classroom-live/icebreaker/icebreaker.gateway.ts
//
// Socket.IO namespace /classroom-live
//   client → 'ib:join'        { slug }          → receives 'ib:state' (percentages only)
//   client → 'ib:admin-join'  { slug, token }   → receives 'ib:admin-state' (with counts)
//   client → 'ib:leave'       { slug }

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
import {
  ICEBREAKER_CHANGED,
  IcebreakerService,
  type IcebreakerChangedEvent,
} from './icebreaker.service';
import { findLiveIcebreaker } from '../live-registry';

const publicRoom = (slug: string) => `ib:${slug}`;
const adminRoom = (slug: string) => `ib-admin:${slug}`;

@WebSocketGateway({
  cors: { origin: CLASS_ALLOWED_ORIGINS, credentials: true },
  transports: ['websocket', 'polling'],
  namespace: '/classroom-live',
  maxHttpBufferSize: 10_000,
})
export class IcebreakerGateway {
  private readonly logger = new Logger(IcebreakerGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly service: IcebreakerService,
    private readonly access: LiveAccessService,
    events: LiveEvents,
  ) {
    events.on(ICEBREAKER_CHANGED, (e: IcebreakerChangedEvent) => void this.onChanged(e));
  }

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
    // The LMS login cookie sent with the socket (same site).
    const origin = client.handshake.headers.origin;
    const who =
      origin && !CLASS_ALLOWED_ORIGINS.includes(origin)
        ? null
        : await this.access.userFromCookie(client.handshake.headers.cookie);
    if (!(await this.access.allows(who, 'icebreaker', slug, 'admin'))) {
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
    if (!s || !findLiveIcebreaker(s)) throw new WsException('Unknown ice-breaker');
    return s;
  }
}
