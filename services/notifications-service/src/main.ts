import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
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
        'https://lebonplan.cm',
        'https://lebonplan-admin.netlify.app',
      ],
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      credentials: true,
    });

    app.useGlobalFilters(new AllExceptionsFilter());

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

    // Configuration Kafka
    const kafkaConfig = {
      clientId: process.env.KAFKA_CLIENT_ID || 'notifications-service',
      brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
      groupId: process.env.KAFKA_GROUP_ID || 'notifications-group',
    };

    app.connectMicroservice(KafkaModule.getMicroserviceOptions(kafkaConfig));
    await app.startAllMicroservices();
    logger.log(`✅ Microservice Kafka connecté via @lebonplan/shared-kafka`);

    // Lancement de l'application HTTP (si applicable)
    const port = Number(process.env.PORT) || 3000;
    await app.listen(port);
    logger.log(`🚀 Application démarrée sur http://localhost:${port}`);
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
