import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // Configuration des services
  const configService = app.get(ConfigService);
  const loggerService = app.get(LoggerService);

  app.useLogger(new Logger());

  // Configuration globale
  const port = configService.get<number>('PORT') || 3004; // Port correct pour escrow-sales
  const corsOrigin =
    configService.get<string>('CORS_ORIGIN') || 'http://localhost:3000';
  const environment = configService.get<string>('NODE_ENV') || 'development';

  // CORS
  app.enableCors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id'],
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      disableErrorMessages: environment === 'production',
    }),
  );

  const kafkaConfig = {
    clientId: process.env.KAFKA_CLIENT_ID || 'escrow-sales-service',
    brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
    groupId: process.env.KAFKA_GROUP_ID || 'escrow-sales-group',
  };

  // Setup microservice for consuming
  app.connectMicroservice(KafkaModule.getMicroserviceOptions(kafkaConfig));

  await app.startAllMicroservices();

  // Configuration des URLs pour Swagger
  const isProd = environment === 'production';
  const publicUrl = isProd
    ? (process.env.API_PUBLIC_URL ?? 'https://api.lebonplan.cm')
    : 'http://localhost:3004';
  const prefix = isProd ? (process.env.API_GLOBAL_PREFIX ?? 'v1') : '';
  const serverUrl = isProd
    ? `${publicUrl}/${prefix}/escrow-sales-service`
    : publicUrl;

  // Swagger Documentation - maintenant disponible en production aussi
  const swaggerConfig = new DocumentBuilder()
    .setTitle('LeBonPlan - Escrow Sales Service API')
    .setDescription(
      'Micro-service de gestion des ventes avec séquestre pour LeBonPlan.\n\n' +
      '**🔐 Authentification :**\n' +
      'Utilisez le bouton "Authorize" ci-dessous pour configurer votre token JWT.\n' +
      'Entrez SEULEMENT le token JWT (sans "Bearer "), Swagger ajoute le préfixe automatiquement.\n\n' +
      '**📥 Download OpenAPI Specification:**\n' +
      '- [📄 JSON Format](/docs-json)\n' +
      '- [📄 YAML Format](/docs-yaml)\n\n' +
      '**Fonctionnalités :**\n' +
      "- Gestion des paniers d'achat\n" +
      '- Négociations et coupons de réduction\n' +
      '- Messages de conversation\n' +
      '- Événements Kafka pour notifications\n\n' +
      '**Architecture :**\n' +
      '- Clean Architecture + DDD\n' +
      '- Use Cases pattern\n' +
      '- Repository pattern\n' +
      '- Event-driven avec Kafka',
    )
    .setVersion('1.0.0')
    .setContact(
      'LeBonPlan Team',
      'https://lebonplan.cm',
      'contact@lebonplan.cm',
    )
    // Ajout des serveurs pour dev et prod
    .addServer('http://localhost:3004', 'Development Server')
    .addServer('https://api.lebonplan.cm/v1/escrow-sales-service', 'Production Server')
    .addTag('System', "Monitoring du système pour les opérations")
    .addTag('Carts', "Gestion des paniers d'achat")
    .addTag('Orders', 'Gestion des commandes')
    .addTag('Negotiations', 'Négociations de prix')
    .addTag('Negotiation Coupons', 'Coupons de négociation')
    .addTag('Messages', 'Messages de conversation')
    .addTag('Conversations', 'Conversations entre utilisateurs')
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

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  // Setup Swagger UI - maintenant disponible en prod aussi
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'Escrow Sales API Docs',
    customfavIcon: '/favicon.ico',
    customCss: `
        .swagger-ui .topbar { display: none }
        .download-url-wrapper {
          padding: 10px 20px;
          background-color: #f7f7f7;
          border-bottom: 1px solid #ddd;
          text-align: center;
        }
        .download-url-wrapper a {
          margin: 0 10px;
          padding: 5px 10px;
          background-color: #007bff;
          color: white;
          text-decoration: none;
          border-radius: 3px;
          font-size: 12px;
        }
        .download-url-wrapper a:hover {
          background-color: #0056b3;
        }
      `,
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      showExtensions: true,
      showCommonExtensions: true,
    },
  });

  // Add OpenAPI JSON endpoint (disponible en prod aussi)
  app.getHttpAdapter().get('/docs-json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="escrow-sales-openapi.json"',
    );
    res.send(JSON.stringify(document, null, 2));
  });

  // YAML endpoint (disponible en prod aussi)
  app.getHttpAdapter().get('/docs-yaml', (req, res) => {
    const yaml = require('js-yaml');
    res.setHeader('Content-Type', 'application/x-yaml');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="escrow-sales-openapi.yaml"',
    );
    res.send(yaml.dump(document));
  });

  loggerService.info('Swagger documentation available', {
    environment,
    docsUrl: `${serverUrl}/docs`,
    jsonUrl: `${serverUrl}/docs-json`,
    yamlUrl: `${serverUrl}/docs-yaml`,
    servers: [
      'http://localhost:3004 (Development)',
      'https://api.lebonplan.cm/v1/escrow-sales-service (Production)'
    ]
  });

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
    memoryUsage: process.memoryUsage(),
  });

  console.log(`
  🚀 Escrow Sales Service is running!
  
  📋 API Documentation: ${serverUrl}/docs
  🔐 Don't forget to authorize with your JWT token!
  📄 OpenAPI JSON: ${serverUrl}/docs-json
  📄 OpenAPI YAML: ${serverUrl}/docs-yaml
  🌐 Server: http://localhost:${port}
  
  🔧 Environment: ${environment}
  📊 CORS Origin: ${corsOrigin}
  🚀 Swagger available in: ${environment === 'production' ? 'PRODUCTION & DEV' : 'DEVELOPMENT'}
  
  📡 Available Servers:
  - Development: http://localhost:3004
  - Production: https://api.lebonplan.cm/v1/escrow-sales-service
  
  ⚠️  IMPORTANT: Utilisez le bouton "Authorize" dans Swagger UI
  `);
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
