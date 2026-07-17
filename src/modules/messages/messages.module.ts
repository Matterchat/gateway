import { Global, Module } from '@nestjs/common';
import { MessagesService } from './messages.service';

@Global()
@Module({
  imports: [],
  providers: [MessagesService],
  exports: [MessagesService],
})
export class MessagesModule {}
