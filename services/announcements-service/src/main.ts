// Trace AVANT tout import lourd : si le process meurt sur un import top-level
// (incompatibilité native, version de Node, etc.), au moins on saura qu'il a démarré.
// eslint-disable-next-line no-console
console.log(`[startup] node=${process.version} pid=${process.pid} cwd=${process.cwd()} node_env=${process.env.NODE_ENV ?? 'unset'}`);

// Garde-fou : un crash dans un import asynchrone passerait inaperçu sans listener.
process.on('unhandledRejection', (reason) => {
  // eslint-disable-next-line no-console
  console.error('[fatal] unhandledRejection', reason);
});
process.on('uncaughtException', (err) => {
  // eslint-disable-next-line no-console
  console.error('[fatal] uncaughtException', err);
});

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

  // Trace immédiate, avant que Nest n'ait initialisé son LoggingModule.
  // Permet de différencier "le binaire ne démarre pas" d'un "crash dans NestFactory.create"
  // quand on debug en prod (docker logs).
  // eslint-disable-next-line no-console
  console.log(`[bootstrap] starting ${new Date().toISOString()} pid=${process.pid} node=${process.version}`);

  try {
    const app = await NestFactory.create(AppModule);
    // eslint-disable-next-line no-console
    console.log(`[bootstrap] AppModule created`);
    const serviceBaseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
    const serviceUrlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/announcements-service';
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

    // Le préfixe HTTP est géré au niveau gateway/proxy, pas par Nest global prefix.

    // Configuration Kafka
    const kafkaConfig = {
      clientId: process.env.KAFKA_CLIENT_ID || 'announcements-service',
      brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
      groupId: process.env.KAFKA_GROUP_ID || 'announcements-group',
    };

    app.connectMicroservice(KafkaModule.getMicroserviceOptions(kafkaConfig));

    // Global filters
    app.useGlobalFilters(new AllExceptionsFilter());

    // Validation : whitelist supprime les champs non définis dans les DTO.
    // forbidNonWhitelisted: false pour ne pas rejeter la requête (éviter 500 quand
    // des champs en trop arrivent, ex. multipart avec image).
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
          const unknownFields: string[] = [];

          errors.forEach((error) => {
            const field = error.property;

            // Si c'est une erreur de propriété non autorisée (forbidNonWhitelisted)
            if (error.constraints && Object.keys(error.constraints).includes('whitelistValidation')) {
              unknownFields.push(field);
            } else {
              const constraints = error.constraints
                ? Object.values(error.constraints)
                : [`${field} has invalid value`];

              errorsByField[field] = constraints;
            }
          });

          // Construire un message plus explicite
          let message = 'Erreur de validation';
          if (unknownFields.length > 0) {
            message = `Paramètres non autorisés : ${unknownFields.join(', ')}. `;
            message += 'Veuillez consulter la documentation de l\'API pour les paramètres acceptés.';
          } else if (Object.keys(errorsByField).length > 0) {
            const fieldNames = Object.keys(errorsByField);
            message = `Erreur de validation sur les champs : ${fieldNames.join(', ')}`;
          }

          return new BadRequestException({
            statusCode: 400,
            message,
            errors: errorsByField,
            unknownFields: unknownFields.length > 0 ? unknownFields : undefined,
          });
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
      .addServer('http://localhost:3003', 'Development Server')
      .addServer('http://localhost:3100/announcements-service', 'Development Gateway Server')
      .addServer('https://api.lebonplan.cm/v1/announcements-service', 'Production Server')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document, {
      customSiteTitle: 'Announcements API Docs',
      swaggerOptions: {
        persistAuthorization: true,
      },
    });

    const port = Number(process.env.PORT) || 3000;
    // Bind explicitement sur 0.0.0.0 : indispensable pour que le proxy Kamal
    // (un autre container du même réseau Docker) puisse joindre /health.
    await app.listen(port, '0.0.0.0');
    // eslint-disable-next-line no-console
    console.log(`[bootstrap] HTTP listening on 0.0.0.0:${port}`);

    logger.log(`✅ Server running at ${serverUrl}`);
    logger.log(`📚 Swagger available at ${serverUrl}/docs`);

    // Kafka est démarré APRÈS le HTTP listen et de manière non bloquante :
    // si Kafka tarde à devenir disponible au boot, le healthcheck Kamal
    // doit pouvoir répondre quand même (le service reste utile pour les
    // routes synchrones). Toute erreur est loggée mais ne tue pas le process.
    void app
      .startAllMicroservices()
      .then(() =>
        logger.log('✅ Microservice Kafka connecté via @lebonplan/shared-kafka'),
      )
      .catch((err: Error) =>
        logger.error(
          `⚠️ Démarrage des microservices Kafka échoué (le service HTTP reste up): ${err.message}`,
          err.stack,
        ),
      );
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
