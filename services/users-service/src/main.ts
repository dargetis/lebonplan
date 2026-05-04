import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe, BadRequestException } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { KafkaModule } from '@lebonplan/shared-kafka';

const buildPublicServiceUrl = (baseUrl: string, urlPrefix: string): string => {
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
  const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
  return normalizedPrefix ? `${normalizedBaseUrl}/${normalizedPrefix}` : normalizedBaseUrl;
};

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule);
    const serviceBaseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
    const serviceUrlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/users-service';
    const serverUrl = buildPublicServiceUrl(serviceBaseUrl, serviceUrlPrefix);

    app.enableCors({
      origin: [
        /^http:\/\/localhost:\d+$/, // localhost:any-port
        /^http:\/\/127\.0\.0\.1:\d+$/, // 127.0.0.1:any-port
        'https://admin.lebonplan.cm',
        'https://lebonplan-admin.netlify.app',
        'https://lebonplan.cm',
      ],
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
      allowedHeaders: 'Content-Type,Authorization,x-correlation-id,Accept,Origin,X-Requested-With',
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
      .addServer('http://localhost:3001', 'Development Server')
      .addServer('http://localhost:3100/users-service', 'Development Gateway Server')
      .addServer('https://api.lebonplan.cm/v1/users-service', 'Production Server')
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
    await app.startAllMicroservices();
    logger.log('✅ Microservice Kafka connecté via @lebonplan/shared-kafka');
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
