import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { IncomingMessage } from 'http';
import { AppService } from './app.service';
import { GatewayEvent } from '@matterchat/contracts';

@WebSocketGateway({
  path: '/',
})
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(private readonly appService: AppService) {}

  // TODO: Handle re-authentication after some period of time
  async handleConnection(client: WebSocket, connection: IncomingMessage) {
    try {
      const url = new URL(connection.url!, 'http://localhost');
      const ticket = url.searchParams.get('ticket');

      if (!ticket) throw new Error('Missing ticket');

      const userId = await this.appService.getUserIdFromTicket(ticket);
      (client as any).userId = userId;

      await this.appService.connect(client, userId);

      client.send(
        JSON.stringify({
          event: GatewayEvent.GatewayConnected,
          data: { userId },
        }),
      );
    } catch (e) {
      this.safeClose(client, 4000, (e as Error).message);
    }
  }

  async handleDisconnect(client: WebSocket) {
    await this.appService.disconnect(client);
  }

  @SubscribeMessage(GatewayEvent.ClientChannelChanged)
  async handleChannelChanged(client: WebSocket, payload: any) {
    try {
      await this.appService.setActiveChannel(client, payload);
    } catch (e) {
      this.safeClose(client, 4000, (e as Error).message);
    }
  }

  @SubscribeMessage(GatewayEvent.ClientMessageSent)
  async handleMessageSent(client: WebSocket, payload: any) {
    try {
      await this.appService.sendMessage(client, payload.message);
    } catch (e) {
      this.safeClose(client, 4000, (e as Error).message);
    }
  }

  private safeClose(client: WebSocket, code: number, message: string) {
    let truncatedMessage = message.slice(0, 123);

    // TODO: Refactor this to use something more performant
    while (Buffer.byteLength(truncatedMessage, 'utf8') > 123) {
      truncatedMessage = truncatedMessage.slice(0, -1);
    }

    console.warn(
      `Closing connection with code ${code} and message: ${truncatedMessage}`,
    );
    client.close(code, truncatedMessage);
  }
}
