import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ConsulService } from './consul/consul.service';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule);

    app.enableCors();

    // Gestion globale des exceptions
    app.useGlobalFilters(new AllExceptionsFilter());

    // Validation globale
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

    // Swagger (OpenAPI)
    const config = new DocumentBuilder()
      .setTitle('Users API')
      .setDescription("Documentation de l'API utilisateurs")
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
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      customSiteTitle: 'Users API Docs',
      swaggerOptions: {
        persistAuthorization: true,
      },
    });

    // Port configurable
    const port = Number(process.env.PORT) || 3000;
    await app.listen(port);

    logger.log(`✅ Application démarrée sur http://localhost:${port}`);
    logger.log(`📚 Documentation Swagger : http://localhost:${port}/docs`);

    const consulService = app.get(ConsulService);
    await consulService.registerService();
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
