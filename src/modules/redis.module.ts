import { ApiConfiguration } from '@matterchat/config';
import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import Redis from 'ioredis';

export const RedisClient = 'REDIS_CLIENT';
export const RedisSubscriber = 'REDIS_SUBSCRIBER';

@Global()
@Module({
  providers: [
    {
      provide: RedisClient,
      useFactory: async () => {
        return new Redis(ApiConfiguration.redis.url);
      },
    },
    {
      provide: RedisSubscriber,
      useFactory: async () => {
        return new Redis(ApiConfiguration.redis.url);
      },
    },
  ],
  exports: [RedisClient, RedisSubscriber],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(
    @Inject(RedisClient) private readonly redisClient: Redis,
    @Inject(RedisSubscriber) private readonly redisSubscriber: Redis,
  ) {}

  onApplicationShutdown(signal?: string) {
    this.redisClient.disconnect();
    this.redisSubscriber.disconnect();
  }
}
