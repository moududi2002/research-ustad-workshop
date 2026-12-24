// backend/src/registrations/registration.gateway.ts

import {
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class RegistrationGateway {
  @WebSocketServer()
  server: Server;

  // Everyone can open this socket, so it only says that there is something new.
  // The admin page then loads the list with its own login.
  notifyNewRegistration() {
    this.server.emit('new-registration');
  }
}