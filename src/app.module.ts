import { Module } from '@nestjs/common';
import { AppService } from './app.service';
import { AppGateway } from './app.gateway';
import { RedisModule } from './modules/redis.module';
import { UsersModule } from './modules/users/users.module';
import { MessagesModule } from './modules/messages/messages.module';
import { ChannelsModule } from './modules/channels/channels.module';

@Module({
  imports: [RedisModule, UsersModule, MessagesModule, ChannelsModule],
  providers: [AppService, AppGateway],
})
export class AppModule {}
