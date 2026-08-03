import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'studio',
})
export class StudioGateway {
  @WebSocketServer()
  server: Server;
}