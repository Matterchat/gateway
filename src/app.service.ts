import { Inject, Injectable } from '@nestjs/common';
import { RedisClient } from './modules/redis.module';
import Redis from 'ioredis';
import { db, User } from '@matterchat/database';
import { UsersService } from './modules/users/users.service';
import { MessagesService } from './modules/messages/messages.service';
import { ChannelsService } from './modules/channels/channels.service';

@Injectable()
export class AppService {
  private readonly clients: {
    socket: WebSocket;
    user: User;
    activeChannelId: string | null;
  }[] = [];

  constructor(
    @Inject(RedisClient) private readonly redisClient: Redis,
    private readonly usersService: UsersService,
    private readonly messagesService: MessagesService,
    private readonly channelsService: ChannelsService,
  ) {}

  async getUserIdFromTicket(ticket: string): Promise<string> {
    const redisKey = `gateway:ticket:${ticket}`;

    // getdel is important -> get + del would allow for race conditions,
    // this way we ensure that the ticket is only valid once and cannot be reused even via race condition.
    const userId = await this.redisClient.getdel(redisKey);
    if (!userId) throw new Error('Invalid or expired ticket');

    return userId;
  }

  async connect(socket: WebSocket, userId: string) {
    const user = await this.usersService.getUserById(userId);

    this.clients.push({
      socket,
      user,
      activeChannelId: null,
    });
  }

  async disconnect(socket: WebSocket) {
    const client = this.findClientBySocket(socket);
    if (!client) return;

    await this.messagesService.unsubscribeClientFromAllChannels(client.socket);
    this.clients.splice(this.clients.indexOf(client), 1);
  }

  async setActiveChannel(socket: WebSocket, channelId: string) {
    const client = this.findClientBySocket(socket);
    if (!client) throw new Error('Client not found');

    const hasAccess = await this.channelsService.checkAccess(
      client.user,
      channelId,
    );
    if (!hasAccess) throw new Error('Access denied to channel');

    client.activeChannelId = channelId;
    this.messagesService.subscribeClientToChannel(client.socket, channelId);
  }

  async sendMessage(socket: WebSocket, message: string) {
    const client = this.findClientBySocket(socket);
    if (!client) throw new Error('Client not found');
    if (!client.activeChannelId)
      throw new Error('Client has no active channel set');

    const hasAccess = await this.channelsService.checkAccess(
      client.user,
      client.activeChannelId,
    );
    if (!hasAccess) throw new Error('Access denied to channel');

    await this.messagesService.sendMessage(
      client.user,
      client.activeChannelId,
      message,
    );
  }

  private findClientBySocket(socket: WebSocket) {
    return this.clients.find((c) => c.socket === socket);
  }
}
