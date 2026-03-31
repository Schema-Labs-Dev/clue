import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

export interface ActivityEvent {
  id: string;
  type: 'buy';
  user: string;       // truncated wallet address shown publicly
  assetId: string;    // tokenId
  assetName: string;
  shares: number;
  price: number;      // pricePerShare in USD (float)
  txHash: string;
  timestamp: string;  // ISO string
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'https://useclue.com', 'https://www.useclue.com'],
    credentials: false,
  },
  namespace: '/events',
})
export class EventsGateway {
  @WebSocketServer() server!: Server;

  emitActivity(event: ActivityEvent): void {
    this.server.emit('activity', event);
  }
}
