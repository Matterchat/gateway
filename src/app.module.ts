import { Module } from '@nestjs/common';
import { AppService } from './app.service';
import { AppGateway } from './app.gateway';
import { RedisModule } from './modules/redis.module';

@Module({
  imports: [RedisModule],
  providers: [AppService, AppGateway],
})
export class AppModule {}
