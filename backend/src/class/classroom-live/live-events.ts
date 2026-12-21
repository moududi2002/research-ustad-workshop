// backend/src/class/classroom-live/live-events.ts
//
// "Something changed" signal from the live services to their socket
// gateways (the old classroom-backend used @nestjs/event-emitter).

import { Injectable } from '@nestjs/common';
import { EventEmitter } from 'events';

@Injectable()
export class LiveEvents extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(20);
  }
}
