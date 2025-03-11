// src/main.ts

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConsulService } from './common/consul/consul.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Validation globale pour tous les DTO
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));

  await app.listen(process.env.PORT || 3003);
}
bootstrap();
