import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import * as url from 'node:url';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule);
    const publicUrl = process.env.API_PUBLIC_URL ?? 'http://localhost:3003';
    const prefix = process.env.API_GLOBAL_PREFIX ?? 'v1';

    app.enableCors();

    app.setGlobalPrefix(prefix);

    // Global filters
    app.useGlobalFilters(new AllExceptionsFilter());

    // Validation
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        stopAtFirstError: false,
        validationError: {
          target: false,
          value: false,
        },
      }),
    );

    // Swagger configuration
    const config = new DocumentBuilder()
      .setTitle('Announcements API')
      .setDescription("Documentation de l'API announcements")
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'Authorization',
          in: 'header',
        },
        'access-token',
      )
      .addServer(publicUrl)
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      customSiteTitle: 'Announcements API Docs',
      swaggerOptions: {
        persistAuthorization: true,
      },
    });

    const port = Number(process.env.PORT) || 3003;
    await app.listen(port);

    logger.log(`✅ Server running at ${publicUrl}/${prefix}`);
    logger.log(`📚 Swagger available at ${publicUrl}/docs`);
  } catch (error: unknown) {
    const err = error as Error;
    logger.error(`🚨 Erreur critique au démarrage : ${err.message}`, err.stack);
    process.exit(1);
  }
}

bootstrap().catch((error) => {
  console.error('Erreur inattendue au démarrage :', error);
  process.exit(1);
});
