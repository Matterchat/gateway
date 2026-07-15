import { OnGatewayConnection, WebSocketGateway } from '@nestjs/websockets';
import { IncomingMessage } from 'http';
import { AppService } from './app.service';
import { GatewayEvent } from '@matterchat/contracts';

@WebSocketGateway({
  path: '/',
})
export class AppGateway implements OnGatewayConnection {
  constructor(private readonly appService: AppService) {}

  async handleConnection(client: WebSocket, connection: IncomingMessage) {
    try {
      const url = new URL(connection.url!, 'http://localhost');
      const ticket = url.searchParams.get('ticket');

      if (!ticket) throw new Error('Missing ticket');

      const userId = await this.appService.getUserIdFromTicket(ticket);
      (client as any).userId = userId;

      client.send(
        JSON.stringify({
          event: GatewayEvent.GatewayConnected,
          data: { userId },
        }),
      );
    } catch (e) {
      client.close(4000, (e as Error).message);
    }
  }
}
