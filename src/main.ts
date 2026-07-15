import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { GatewayConfiguration } from '@matterchat/config';
import { WsAdapter } from '@nestjs/platform-ws';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // TODO: Add config
  app.enableCors();
  app.useWebSocketAdapter(new WsAdapter(app));

  await app.listen(GatewayConfiguration.http.port);
}
void bootstrap();
