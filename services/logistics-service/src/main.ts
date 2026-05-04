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

  const configService = app.get(ConfigService);
  const loggerService = app.get(LoggerService);

  app.useLogger(new Logger());

  const port = configService.get<number>('PORT') || 3005;
  const environment = configService.get<string>('NODE_ENV') || 'development';

  app.enableCors({
    origin: [
      /^http:\/\/localhost:\d+$/, // localhost:any-port
      /^http:\/\/127\.0\.0\.1:\d+$/, // 127.0.0.1:any-port
      'https://admin.lebonplan.cm',
      'https://lebonplan-admin.netlify.app',
      'https://lebonplan.cm',
    ],
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-correlation-id',
      'Accept',
      'Origin',
      'X-Requested-With',
      'X-Goog-FieldMask',
      'x-goog-fieldmask',
    ],
    preflightContinue: false,
    optionsSuccessStatus: 204,
    credentials: true,
  });

  // whitelist supprime les champs non définis ; forbidNonWhitelisted: false évite 500 sur champs en trop
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      transformOptions: { enableImplicitConversion: true },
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

  const kafkaConfig = {
    clientId: process.env.KAFKA_CLIENT_ID || 'logistics-service',
    brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
    groupId: process.env.KAFKA_GROUP_ID || 'logistics-group',
  };

  app.connectMicroservice(KafkaModule.getMicroserviceOptions(kafkaConfig));

  const serviceBaseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
  const serviceUrlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/logistics-service';
  const serverUrl = buildPublicServiceUrl(serviceBaseUrl, serviceUrlPrefix);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('LeBonPlan - Logistics Service API')
    .setDescription(
      'Micro-service de gestion de la logistique pour LeBonPlan.\n\n' +
      '**🔐 Authentification :**\n' +
      'Utilisez le bouton "Authorize" ci-dessous pour configurer votre token JWT.\n' +
      'Entrez SEULEMENT le token JWT (sans "Bearer "), Swagger ajoute le préfixe automatiquement.\n\n' +
      '**📥 Download OpenAPI Specification:**\n' +
      '- [📄 JSON Format](/docs-json)\n' +
      '- [📄 YAML Format](/docs-yaml)\n\n' +
      '**Fonctionnalités principales :**\n' +
      '- **Packages (Colis)** : Création avec QR codes sécurisés, tracking et suivi détaillé\n' +
      '- **Deliveries (Livraisons)** : Workflow complet avec étapes orchestrées (Pure LinkedList)\n' +
      '- **Delivery Steps (Étapes)** : Séquence flexible vendeur → relais → transporteur → relais → acheteur\n' +
      '- **Relay Points (Points Relais)** : Gestion des points de collecte et distribution\n' +
      '- **Transporters (Transporteurs)** : Gestion des acteurs de transport (moto, taxi, agence)\n' +
      '- Événements Kafka en temps réel pour notifications\n\n' +
      '**Relations entre entités :**\n' +
      '- 1 Package (colis) → 1 Delivery (livraison) → N Delivery Steps (étapes)\n' +
      '- Chaque étape connecte 2 acteurs : handler → recipient\n' +
      '- Architecture Pure LinkedList pour flexibilité maximale\n\n' +
      '**Architecture :**\n' +
      '- Clean Architecture + DDD\n' +
      '- Event-driven avec Kafka',
    )
    .setVersion('1.0.0')
    .setContact(
      'LeBonPlan Team',
      'https://lebonplan.cm',
      'contact@lebonplan.cm',
    )
    .addServer('http://localhost:3005', 'Development Server')
    .addServer('http://localhost:3100/logistics-service', 'Development Gateway Server')
    .addServer('https://api.lebonplan.cm/v1/logistics-service', 'Production Server')
    .addTag('System', 'Monitoring du système pour les opérations')
    .addTag('Packages', 'Gestion des colis (packages) - Création, QR codes sécurisés et suivi détaillé. Un colis est l\'entité physique à livrer avec son code de tracking unique.')
    .addTag('Deliveries', 'Workflow de livraison (deliveries) - Processus logistique complet d\'un colis. Chaque livraison contient une séquence d\'étapes (delivery steps) orchestrées via Pure LinkedList.')
    .addTag('Address', 'Gestion des adresses - Géocodage, validation et calcul de routes entre différentes localisations.')
    .addTag('Relay Points', 'Gestion des points relais (relay points) - Points de collecte et distribution intermédiaires dans le processus de livraison.')
    .addTag('Transporters', 'Gestion des transporteurs - Acteurs de transport (motos, taxis, véhicules cargo, etc.) responsables de la livraison physique des colis.')
    .addTag('Agencies', 'Gestion des agences de transport - Entreprises regroupant plusieurs transporteurs et points relais pour les livraisons inter-villes.')
    .addTag('Agency Pricings', 'Tarification des agences - Grilles tarifaires spécifiques aux agences pour les routes inter-villes.')
    .addTag('Pricing', 'Tarification système - Calcul des prix de livraison basé sur la distance, le poids et les tarifs configurés (agences ou système).')
    .addTag('Settings', 'Configuration système - Paramètres globaux de tarification et limites pour les livraisons intra-ville.')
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

  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'Logistics API Docs',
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

  app.getHttpAdapter().get('/docs-json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="logistics-openapi.json"',
    );
    res.send(JSON.stringify(document, null, 2));
  });

  app.getHttpAdapter().get('/docs-yaml', (req, res) => {
    res.setHeader('Content-Type', 'application/x-yaml');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="logistics-openapi.yaml"',
    );
    res.send(yaml.dump(document));
  });

  loggerService.info('Swagger documentation available', {
    environment,
    docsUrl: `${serverUrl}/docs`,
    jsonUrl: `${serverUrl}/docs-json`,
    yamlUrl: `${serverUrl}/docs-yaml`,
    servers: [
      'http://localhost:3005 (Development)',
      'http://localhost:3100/logistics-service (Development Gateway)',
      'https://api.lebonplan.cm/v1/logistics-service (Production)'
    ]
  });

  process.on('SIGTERM', () => {
    loggerService.info('SIGTERM received, shutting down gracefully');
    app.close().catch((error) => {
      loggerService.error('Error during SIGTERM shutdown', error);
      process.exit(1);
    });
  });

  process.on('SIGINT', () => {
    loggerService.info('SIGINT received, shutting down gracefully');
    app.close().catch((error) => {
      loggerService.error('Error during SIGINT shutdown', error);
      process.exit(1);
    });
  });

  await app.listen(port);

  loggerService.info('Logistics Service started successfully', {
    port,
    environment,
    corsOrigin: 'https://admin.lebonplan.cm',
    swaggerEnabled: environment !== 'production',
    pid: process.pid,
    nodeVersion: process.version,
    memoryUsage: process.memoryUsage(),
  });

  console.log(`
  🚀 Logistics Service is running!
  
  📋 API Documentation: ${serverUrl}/docs
  🔐 Don't forget to authorize with your JWT token!
  📄 OpenAPI JSON: ${serverUrl}/docs-json
  📄 OpenAPI YAML: ${serverUrl}/docs-yaml
  🌐 Server: http://localhost:${port}
  
  🔧 Environment: ${environment}
  📊 CORS Origin: https://admin.lebonplan.cm
  🚀 Swagger available in: ${environment === 'production' ? 'PRODUCTION & DEV' : 'DEVELOPMENT'}
  
  📡 Available Servers:
  - Development: http://localhost:3005
  - Development Gateway: http://localhost:3100/logistics-service
    - Production: https://api.lebonplan.cm/v1/logistics-service
  
  `);

  await app.startAllMicroservices();
  loggerService.info('Kafka microservice connected', {
    clientId: kafkaConfig.clientId,
    brokers: kafkaConfig.brokers,
    groupId: kafkaConfig.groupId,
  });
}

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
