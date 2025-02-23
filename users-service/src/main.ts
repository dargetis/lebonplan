import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { readFileSync } from 'fs';
import { SwaggerModule } from '@nestjs/swagger';
import { parse } from 'yaml';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Lire le fichier YAML
  const openApiDoc = readFileSync('./docs/openapi.yaml', 'utf8');

  // Parser le YAML en JS
  const swaggerDocument = parse(openApiDoc);

  // Configurer Swagger
  SwaggerModule.setup('docs', app, swaggerDocument, {
    customSiteTitle: 'Users API Docs',
  });

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
