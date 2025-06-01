import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    // Utiliser le logger partagé comme logger par défaut
    bufferLogs: true
  });

  // Configuration des services
  const configService = app.get(ConfigService);
  const loggerService = app.get(LoggerService);

  // Remplacer le logger par défaut
  app.useLogger(new Logger());

  // Configuration globale
  const port = configService.get<number>('PORT') || 3002;
  const corsOrigin = configService.get<string>('CORS_ORIGIN') || 'http://localhost:3000';
  const environment = configService.get<string>('NODE_ENV') || 'development';

  // CORS
  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id'],
    credentials: true
  });

  // Global validation pipe
  app.useGlobalPipes(new ValidationPipe({
    transform: true, // Transformer automatiquement les types
    whitelist: true, // Supprimer les propriétés non définies dans les DTOs
    forbidNonWhitelisted: true, // Rejeter les propriétés non autorisées
    disableErrorMessages: environment === 'production' // Masquer les détails en prod
  }));

  const config = {
    clientId: process.env.KAFKA_CLIENT_ID || 'escrow-sales-service',
    brokers: (process.env.KAFKA_BROKERS || '127.0.0.1:9092').split(','),
    groupId: process.env.KAFKA_GROUP_ID || 'escrow-sales-group'
  };

  // Setup microservice for consuming
  app.connectMicroservice(KafkaModule.getMicroserviceOptions(config));

  // Swagger Documentation
  if (environment !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('LeBonPlan - Escrow Sales Service API')
      .setDescription(`markdown
        Micro-service de gestion des ventes avec séquestre pour LeBonPlan.
        
        **Fonctionnalités :**
        - Gestion des paniers d'achat
        - Négociations et coupons de réduction
        - Commandes et système de séquestre
        - Événements Kafka pour notifications
        
        **Architecture :**
        - Clean Architecture + DDD
        - Use Cases pattern
        - Repository pattern
        - Event-driven avec Kafka
      `)
      .setVersion('1.0.0')
      .setContact(
        'LeBonPlan Team',
        'https://lebonplan.cm',
        'contact@lebonplan.cm'
      )
      .addTag('Carts', 'Gestion des paniers d\'achat')
      .addTag('Negotiations', 'Négociations de prix')
      .addTag('Orders', 'Commandes et séquestre (à venir)')
      .addBearerAuth() // Pour authentification future
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      customSiteTitle: 'Escrow Sales API Docs',
      customfavIcon: '/favicon.ico',
      customCss: '.swagger-ui .topbar { display: none }',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showExtensions: true,
        showCommonExtensions: true
      }
    });

    loggerService.info('Swagger documentation available', {
      url: `http://localhost:${port}/api/docs`
    });
  }

  // Global exception filter (optionnel, à ajouter plus tard)
  // app.useGlobalFilters(new AllExceptionsFilter(loggerService));

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    loggerService.info('SIGTERM received, shutting down gracefully');
    await app.close();
  });

  process.on('SIGINT', async () => {
    loggerService.info('SIGINT received, shutting down gracefully');
    await app.close();
  });

  // Démarrer le serveur
  await app.listen(port);

  // Logging de démarrage
  loggerService.info('Escrow Sales Service started successfully', {
    port,
    environment,
    corsOrigin,
    swaggerEnabled: environment !== 'production',
    pid: process.pid,
    nodeVersion: process.version,
    memoryUsage: process.memoryUsage()
  });

  if (environment !== 'production') {
    console.log(`
    🚀 Escrow Sales Service is running!
    
    📋 API Documentation: http://localhost:${port}/api/docs
    🌐 Server: http://localhost:${port}
    🔍 Health Check: http://localhost:${port}/api/v1/health (à implémenter)
    
    🔧 Environment: ${environment}
    📊 CORS Origin: ${corsOrigin}
    `);
  }
}

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

bootstrap().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});