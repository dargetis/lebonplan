// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Gateway');
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: [
      /^http:\/\/localhost:\d+$/, // localhost:any-port
      /^http:\/\/127\.0\.0\.1:\d+$/, // 127.0.0.1:any-port
      'https://lebonplan-admin.netlify.app',
      'https://lebonplan.cm',
    ],
    credentials: true,
  });

  const port = +(process.env.PORT || 3000);
  await app.listen(port);
  logger.log(`🚀 API‑Gateway prêt sur http://localhost:${port}`);
}
bootstrap();
