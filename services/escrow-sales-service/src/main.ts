import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger, BadRequestException } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';
import * as yaml from 'js-yaml';

import { AppModule } from './app.module';

const buildPublicServiceUrl = (baseUrl: string, urlPrefix: string): string => {
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
  const normalizedPrefix = urlPrefix.replace(/^\/+|\/+$/g, '');
  return normalizedPrefix ? `${normalizedBaseUrl}/${normalizedPrefix}` : normalizedBaseUrl;
};

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // Configuration des services
  const configService = app.get(ConfigService);
  const loggerService = app.get(LoggerService);
  app.useLogger(new Logger());

  // Configuration globale
  const port = configService.get<number>('PORT') || 3004;
  const corsOrigins = [
    'https://admin.lebonplan.cm',
    'https://lebonplan-admin.netlify.app',
    'https://lebonplan.cm',
    /^http:\/\/localhost:\d+$/,
    /^http:\/\/127\.0\.0\.1:\d+$/,
  ];
  const environment = configService.get<string>('NODE_ENV') || 'development';

  // CORS
  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id', 'Accept', 'Origin', 'X-Requested-With'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
    credentials: true,
  });

  // whitelist supprime les champs non définis ; forbidNonWhitelisted: false évite 500 sur champs en trop
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: false,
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
    clientId: process.env.KAFKA_CLIENT_ID || 'escrow-sales-service',
    brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
    groupId: process.env.KAFKA_GROUP_ID || 'escrow-sales-group',
  };

  app.connectMicroservice(KafkaModule.getMicroserviceOptions(kafkaConfig));

  // URLs dynamiques pour Swagger
  const serviceBaseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
  const serviceUrlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/escrow-sales-service';
  const serverUrl = buildPublicServiceUrl(serviceBaseUrl, serviceUrlPrefix);

  // Configuration Swagger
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
    // Définition des serveurs
    .addServer(`http://localhost:${port}`, 'Development Server')
    .addServer('http://localhost:3100/escrow-sales-service', 'Development Gateway Server')
    .addServer('https://api.lebonplan.cm/v1/escrow-sales-service', 'Production Server')
    // Tags
    .addTag('System', "Monitoring du système pour les opérations")
    .addTag('Carts', "Gestion des paniers d'achat")
    .addTag('Orders', 'Gestion des commandes')
    .addTag('Negotiations', 'Négociations de prix')
    .addTag('Negotiation Coupons', 'Coupons de négociation')
    .addTag('Messages', 'Messages de conversation')
    .addTag('Conversations', 'Conversations entre utilisateurs')
    // Authentification JWT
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

  // Setup Swagger UI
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

  // Endpoints OpenAPI
  app.getHttpAdapter().get('/docs-json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="escrow-sales-openapi.json"',
    );
    res.send(JSON.stringify(document, null, 2));
  });

  app.getHttpAdapter().get('/docs-yaml', (req, res) => {
    res.setHeader('Content-Type', 'application/x-yaml');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="escrow-sales-openapi.yaml"',
    );
    res.send(yaml.dump(document));
  });

  // Logging Swagger
  loggerService.info('Swagger documentation available', {
    environment,
    docsUrl: `${serverUrl}/docs`,
    jsonUrl: `${serverUrl}/docs-json`,
    yamlUrl: `${serverUrl}/docs-yaml`,
    servers: [
      `http://localhost:${port} (Development)`,
      'http://localhost:3100/escrow-sales-service (Development Gateway)',
      'https://api.lebonplan.cm/v1/escrow-sales-service (Production)',
    ],
  });

  // Arrêt gracieux
  process.on('SIGTERM', async () => {
    loggerService.info('SIGTERM reçu, arrêt en cours...');
    await app.close();
  });

  process.on('SIGINT', async () => {
    loggerService.info('SIGINT reçu, arrêt en cours...');
    await app.close();
  });

  // Démarrage du serveur
  await app.listen(port);

  // Logging du démarrage
  loggerService.info('Escrow Sales Service démarré avec succès', {
    port,
    environment,
    corsOrigin: 'https://admin.lebonplan.cm',
    swaggerEnabled: true,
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
  🌐 Server: ${serverUrl}
  
  🔧 Environment: ${environment}
  📊 CORS Origin: https://admin.lebonplan.cm
  📡 Available Servers:
    - Development: http://localhost:${port}
    - Development Gateway: http://localhost:3100/escrow-sales-service
    - Production: https://api.lebonplan.cm/v1/escrow-sales-service
  `);

  await app.startAllMicroservices();
  loggerService.info('Kafka microservice connected', {
    clientId: kafkaConfig.clientId,
    brokers: kafkaConfig.brokers,
    groupId: kafkaConfig.groupId,
  });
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
