import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import { readFileSync } from 'fs';
import { parse } from 'yaml';


async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  try {
    // Configurer Swagger
    const openApiDoc = readFileSync('./docs/openapi.yaml', 'utf8');
    const swaggerDocument = parse(openApiDoc);
    SwaggerModule.setup('docs', app, swaggerDocument, { customSiteTitle: 'Users API Docs' });

    // Démarrer l'application
    const port = Number(process.env.PORT) || 3001;
    await app.listen(port);
    logger.log(`✅ Application démarrée sur le port ${port}`);

  } catch (error) {
    logger.error(`🚨 Erreur critique au démarrage : ${error.message}`, error.stack);
    process.exit(1);
  }
}

bootstrap();
