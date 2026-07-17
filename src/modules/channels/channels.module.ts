import { Global, Module } from '@nestjs/common';
import { ChannelsService } from './channels.service';

@Global()
@Module({
  providers: [ChannelsService],
  exports: [ChannelsService],
})
export class ChannelsModule {}
