import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe, BadRequestException } from '@nestjs/common';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ConsulService } from './consul/consul.service';
import { KafkaModule } from '@lebonplan/shared-kafka';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule);

    // Configuration globale : CORS, validation, filtres d'exception
    app.enableCors({
      origin: [
        /^http:\/\/localhost:\d+$/, // localhost:any-port
        /^http:\/\/127\.0\.0\.1:\d+$/, // 127.0.0.1:any-port
        'https://admin.lebonplan.cm',
        'https://lebonplan.cm',
        'https://lebonplan-admin.netlify.app',
      ],
      methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id', 'Accept', 'Origin', 'X-Requested-With'],
      preflightContinue: false,
      optionsSuccessStatus: 204,
      credentials: true,
    });

    app.useGlobalFilters(new AllExceptionsFilter());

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

    // Configuration Kafka
    const kafkaConfig = {
      clientId: process.env.KAFKA_CLIENT_ID || 'notifications-service',
      brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
      groupId: process.env.KAFKA_GROUP_ID || 'notifications-group',
    };

    app.connectMicroservice(KafkaModule.getMicroserviceOptions(kafkaConfig));

    // Lancement de l'application HTTP (si applicable)
    const port = Number(process.env.PORT) || 3000;
    await app.listen(port);
    logger.log(`🚀 Application démarrée sur http://localhost:${port}`);
    await app.startAllMicroservices();
    logger.log(`✅ Microservice Kafka connecté via @lebonplan/shared-kafka`);
  } catch (error: unknown) {
    const err = error as Error;
    logger.error(`❌ Échec du démarrage : ${err.message}`, err.stack);
    process.exit(1);
  }
}

bootstrap().catch((error) => {
  console.error('Erreur inattendue au démarrage :', error);
  process.exit(1);
});
