import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ConsulService } from './consul/consul.service';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule);

    // Configuration globale : CORS, validation, filtres d'exception
    app.enableCors();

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

    // Configuration Kafka (microservice)
    const kafkaBroker = process.env.KAFKA_BROKER || 'localhost:9092';
    const kafkaGroup = process.env.KAFKA_GROUP || 'notifications-consumer';

    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.KAFKA,
      options: {
        client: {
          brokers: [kafkaBroker],
        },
        consumer: {
          groupId: kafkaGroup,
        },
      },
    });

    await app.startAllMicroservices();
    logger.log(
      `✅ Microservice Kafka connecté (broker: ${kafkaBroker}, group: ${kafkaGroup})`,
    );

    // Lancement de l'application HTTP (si applicable)
    const port = Number(process.env.PORT) || 3000;
    await app.listen(port);
    logger.log(`🚀 Application démarrée sur http://localhost:${port}`);

    const consulService = app.get(ConsulService);
    await consulService.registerService();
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
