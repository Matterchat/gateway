import { Inject, Injectable } from '@nestjs/common';
import { RedisClient } from './modules/redis.module';
import Redis from 'ioredis';

@Injectable()
export class AppService {
  constructor(@Inject(RedisClient) private readonly redisClient: Redis) {}

  async getUserIdFromTicket(ticket: string): Promise<string> {
    const redisKey = `gateway:ticket:${ticket}`;

    // getdel is important -> get + del would allow for race conditions,
    // this way we ensure that the ticket is only valid once and cannot be reused even via race condition.
    const userId = await this.redisClient.getdel(redisKey);
    if (!userId) throw new Error('Invalid or expired ticket');

    return userId;
  }
}
