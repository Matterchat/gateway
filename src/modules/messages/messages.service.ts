import { db, Message, User } from '@matterchat/database';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { RedisClient, RedisSubscriber } from '../redis.module';
import Redis from 'ioredis';
import { GatewayEvent, UserModel } from '@matterchat/contracts';
import { randomUUID } from 'crypto';

@Injectable()
export class MessagesService implements OnApplicationBootstrap {
  private readonly channelSubscriptions: Map<string, Set<WebSocket>> =
    new Map();

  constructor(
    @Inject(RedisClient) private readonly redisClient: Redis,
    @Inject(RedisSubscriber) private readonly redisSubscriber: Redis,
  ) {}

  async onApplicationBootstrap() {
    await this.setupRedisSubscriptions();
  }

  private async setupRedisSubscriptions() {
    await this.redisSubscriber.subscribe('system:messages');

    this.redisSubscriber.on('message', async (channel, message) => {
      switch (channel) {
        case 'system:messages':
          return await this.processRedisSystemMessagesEvent(message);
        default:
          console.warn(`Received message from unknown channel: ${channel}`);
          return;
      }
    });
  }

  private async processRedisSystemMessagesEvent(message: string) {
    const parsedMessage = JSON.parse(message);

    await this.broadcastMessageToClients(parsedMessage);
  }

  async subscribeClientToChannel(client: WebSocket, channelId: string) {
    // Ensure only one channel subscription per client at a time
    await this.unsubscribeClientFromAllChannels(client);

    if (!this.channelSubscriptions.has(channelId))
      this.channelSubscriptions.set(channelId, new Set());
    this.channelSubscriptions.get(channelId)!.add(client);
  }

  async unsubscribeClientFromAllChannels(client: WebSocket) {
    const subscribedChannels =
      await this.getSubscribedChannelsForClient(client);
    await Promise.all(
      subscribedChannels.map(async (subscribedChannelId) => {
        await this.unsubscribeClientFromChannel(client, subscribedChannelId);
      }),
    );
  }

  async unsubscribeClientFromChannel(client: WebSocket, channelId: string) {
    const clients = this.channelSubscriptions.get(channelId);
    if (!clients) return;

    clients.delete(client);

    if (clients.size === 0) this.channelSubscriptions.delete(channelId);
  }

  async getSubscribedChannelsForClient(client: WebSocket): Promise<string[]> {
    const subscribedChannels: string[] = [];

    for (const [channelId, clients] of this.channelSubscriptions.entries()) {
      if (clients.has(client)) subscribedChannels.push(channelId);
    }

    return subscribedChannels;
  }

  private async broadcastMessageToClients(message: Message) {
    const clients = this.channelSubscriptions.get(message.channelId);
    if (!clients) return;

    const payload = JSON.stringify({
      event: GatewayEvent.GatewayMessageReceived,
      data: message,
    });

    for (const client of clients) {
      client.send(payload);
    }
  }

  async sendMessage(user: User, channelId: string, message: string) {
    const msgEntity = await db.message.create({
      data: {
        id: randomUUID(),
        content: message,
        channelId,
        userId: user.id,
      },
    });

    // Push into redis pub/sub
    await this.redisClient.publish(
      `system:messages`,
      JSON.stringify(msgEntity),
    );
  }
}
