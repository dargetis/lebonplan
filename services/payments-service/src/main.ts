import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger, BadRequestException } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';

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

  const port = configService.get<number>('PORT') || 3006;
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

  const kafkaConfig = {
    clientId: process.env.KAFKA_CLIENT_ID || 'payments-service',
    brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
    groupId: process.env.KAFKA_GROUP_ID || 'payments-group',
  };

  app.connectMicroservice(KafkaModule.getMicroserviceOptions(kafkaConfig));

  const serviceBaseUrl = process.env.SERVICE_BASE_URL ?? 'https://api.lebonplan.cm';
  const serviceUrlPrefix = process.env.SERVICE_URL_PREFIX ?? '/v1/payments-service';
  const serverUrl = buildPublicServiceUrl(serviceBaseUrl, serviceUrlPrefix);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('LeBonPlan - Payments Service API')
    .setDescription(
      'Micro-service de gestion des paiements pour LeBonPlan.\n\n' +
      '**🔐 Authentification :**\n' +
      'Utilisez le bouton "Authorize" ci-dessous pour configurer votre token JWT.\n' +
      'Entrez SEULEMENT le token JWT (sans "Bearer "), Swagger ajoute le préfixe automatiquement.\n\n' +
      '**📥 Download OpenAPI Specification:**\n' +
      '- [📄 JSON Format](/docs-json)\n' +
      '- [📄 YAML Format](/docs-yaml)\n\n' +
      '**Fonctionnalités :**\n' +
      '- Capture et traitement des webhooks\n' +
      '- Configuration hiérarchique des settings\n' +
      '- Intégration Y-Note (Orange Money, MTN)\n' +
      '- Événements Kafka pour notifications\n\n' +
      '**Architecture :**\n' +
      '- Clean Architecture + DDD\n' +
      '- Repository pattern\n' +
      '- Event-driven avec Kafka',
    )
    .setVersion('1.0.0')
    .setContact(
      'LeBonPlan Team',
      'https://lebonplan.cm',
      'contact@lebonplan.cm',
    )
    .addServer('http://localhost:3006', 'Development Server')
    .addServer('http://localhost:3100/payments-service', 'Development Gateway Server')
    .addServer('https://api.lebonplan.cm/v1/payments-service', 'Production Server')
    .addTag('Health', 'Health check et monitoring du système')
    .addTag('Payment Requests', 'Création de demandes de paiement mobile')
    .addTag('Settings', 'Configuration du service')
    .addTag('Webhooks', 'Capture des webhooks')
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
    customSiteTitle: 'Payments API Docs',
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
      'attachment; filename=\"payments-openapi.json\"',
    );
    res.send(JSON.stringify(document, null, 2));
  });

  app.getHttpAdapter().get('/docs-yaml', (req, res) => {
    const yaml = require('js-yaml');
    res.setHeader('Content-Type', 'application/x-yaml');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=\"payments-openapi.yaml\"',
    );
    res.send(yaml.dump(document));
  });

  loggerService.info('Swagger documentation available', {
    environment,
    docsUrl: `${serverUrl}/docs`,
    jsonUrl: `${serverUrl}/docs-json`,
    yamlUrl: `${serverUrl}/docs-yaml`,
    servers: [
      'http://localhost:3006 (Development)',
      'http://localhost:3100/payments-service (Development Gateway)',
      'https://api.lebonplan.cm/v1/payments-service (Production)'
    ]
  });

  process.on('SIGTERM', async () => {
    loggerService.info('SIGTERM received, shutting down gracefully');
    await app.close();
  });

  process.on('SIGINT', async () => {
    loggerService.info('SIGINT received, shutting down gracefully');
    await app.close();
  });

  await app.listen(port);

  loggerService.info('Payments Service started successfully', {
    port,
    environment,
    corsOrigin: 'https://admin.lebonplan.cm',
    swaggerEnabled: environment !== 'production',
    pid: process.pid,
    nodeVersion: process.version,
    memoryUsage: process.memoryUsage(),
  });

  console.log(`
  🚀 Payments Service is running!
  
  📋 API Documentation: ${serverUrl}/docs
  🔐 Don't forget to authorize with your JWT token!
  📄 OpenAPI JSON: ${serverUrl}/docs-json
  📄 OpenAPI YAML: ${serverUrl}/docs-yaml
  🌐 Server: http://localhost:${port}
  
  🔧 Environment: ${environment}
  📊 CORS Origin: https://admin.lebonplan.cm
  🚀 Swagger available in: ${environment === 'production' ? 'PRODUCTION & DEV' : 'DEVELOPMENT'}
  
  📡 Available Servers:
  - Development: http://localhost:3006
  - Development Gateway: http://localhost:3100/payments-service
  - Production: https://api.lebonplan.cm/v1/payments-service
  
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
