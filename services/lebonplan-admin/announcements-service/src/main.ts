import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { SwaggerModule, OpenAPIObject } from '@nestjs/swagger';
import { parse } from 'yaml';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // Validation globale pour tous les DTO
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Configuration Swagger
  let swaggerDocument: OpenAPIObject | null = null;
  try {
    const openApiDoc = readFileSync('./docs/openapi.yaml', 'utf8');
    swaggerDocument = parse(openApiDoc) as OpenAPIObject; // Correction ici
  } catch (error) {
    logger.error('Erreur lors du chargement du fichier OpenAPI:', error);
    process.exit(1);
  }

  if (swaggerDocument) {
    SwaggerModule.setup('docs', app, swaggerDocument, {
      customSiteTitle: 'Announcements API Docs',
    });
  }

  const PORT = process.env.PORT || 3003;
  await app.listen(PORT);
  logger.log(`Application démarrée sur http://localhost:${PORT}`);
}

bootstrap().catch((error) => {
  console.error("Erreur critique lors du démarrage de l'application:", error);
  process.exit(1);
});
