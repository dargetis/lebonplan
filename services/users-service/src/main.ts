import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe, BadRequestException } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { KafkaModule } from '@lebonplan/shared-kafka';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule);
    const isProd = process.env.NODE_ENV === 'production';

    const publicUrl = isProd
      ? (process.env.API_PUBLIC_URL ?? 'https://api.lebonplan.cm')
      : 'http://localhost:3001';

    const prefix = isProd ? (process.env.API_GLOBAL_PREFIX ?? 'v1') : '';

    const serverUrl = isProd
      ? `${publicUrl}/${prefix}/users-service`
      : publicUrl;

    app.enableCors({
      origin: [
        /^http:\/\/localhost:\d+$/, // localhost:any-port
        /^http:\/\/127\.0\.0\.1:\d+$/, // 127.0.0.1:any-port
        publicUrl, // Production URL
        'https://lebonplan-admin.netlify.app',
        'https://lebonplan.cm',
      ],
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
      preflightContinue: false,
      optionsSuccessStatus: 204,
      credentials: true,
    });

    // Configuration Kafka
    const kafkaConfig = {
      clientId: process.env.KAFKA_CLIENT_ID || 'users-service',
      brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
      groupId: process.env.KAFKA_GROUP_ID || 'users-group',
    };

    app.connectMicroservice(KafkaModule.getMicroserviceOptions(kafkaConfig));
    await app.startAllMicroservices();

    // Global filters
    app.useGlobalFilters(new AllExceptionsFilter());

    // Validation
    // whitelist supprime les champs non définis ; forbidNonWhitelisted: false évite 500 sur champs en trop
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        stopAtFirstError: false,
        validationError: {
          target: false,
          value: false,
        },
        disableErrorMessages: false,
        // Structure d'erreur exploitable côté frontend
        exceptionFactory: (errors) => {
          // Grouper les erreurs par champ pour faciliter le traitement frontend
          const errorsByField: Record<string, string[]> = {};
          
          errors.forEach((error) => {
            const field = error.property;
            const constraints = error.constraints 
              ? Object.values(error.constraints)
              : [`${field} has invalid value`];
            
            errorsByField[field] = constraints;
          });

          return new BadRequestException({
            statusCode: 400,
            message: 'Erreur de validation',
            errors: errorsByField,
          });
        },
      }),
    );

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
      .addServer(serverUrl)
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      customSiteTitle: 'Users API Docs',
      swaggerOptions: {
        persistAuthorization: true,
      },
    });

    const port = Number(process.env.PORT) || 3000;
    await app.listen(port);

    logger.log(`✅ Server port: ${port}`);
    logger.log(`✅ Server running at ${serverUrl}`);
    logger.log(`📚 Swagger available at ${serverUrl}/docs`);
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
