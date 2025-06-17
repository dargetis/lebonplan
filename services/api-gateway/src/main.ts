// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Gateway');
  const app = await NestFactory.create(AppModule);

  app.enableCors({ origin: '*' });

  const port = +(process.env.PORT || 3000);
  await app.listen(port);
  logger.log(`🚀 API‑Gateway prêt sur http://localhost:${port}`);
}
bootstrap();
