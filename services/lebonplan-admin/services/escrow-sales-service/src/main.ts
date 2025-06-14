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
    brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
    groupId: process.env.KAFKA_GROUP_ID || 'escrow-sales-group'
  };

  // Setup microservice for consuming
  app.connectMicroservice(KafkaModule.getMicroserviceOptions(config));

  // Swagger Documentation
  if (environment !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('LeBonPlan - Escrow Sales Service API')
      .setDescription(
        'Micro-service de gestion des ventes avec séquestre pour LeBonPlan.\n\n' +
        '**📥 Download OpenAPI Specification:**\n' +
        '- [📄 JSON Format](/docs-json)\n' +
        '- [📄 YAML Format](/docs-yaml)\n\n' +
        '**Fonctionnalités :**\n' +
        '- Gestion des paniers d\'achat\n' +
        '- Négociations et coupons de réduction\n' +
        '- Commandes et système de séquestre\n' +
        '- Événements Kafka pour notifications\n\n' +
        '**Architecture :**\n' +
        '- Clean Architecture + DDD\n' +
        '- Use Cases pattern\n' +
        '- Repository pattern\n' +
        '- Event-driven avec Kafka'
      )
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
      customJs: `
        window.onload = function() {
          // Wait for Swagger UI to load
          setTimeout(function() {
            const infoSection = document.querySelector('.swagger-ui .info');
            if (infoSection) {
              const downloadWrapper = document.createElement('div');
              downloadWrapper.className = 'download-url-wrapper';
              downloadWrapper.innerHTML = \`
                <strong>📥 Download OpenAPI Specification:</strong>
                <a href="/docs-json" download="openapi.json">JSON</a>
                <a href="/docs-yaml" download="openapi.yaml">YAML</a>
              \`;
              infoSection.insertAdjacentElement('afterend', downloadWrapper);
            }
          }, 1000);
        }
      `,
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
        urls: [
          {
            url: '/docs-json',
            name: 'OpenAPI JSON'
          },
          {
            url: '/docs-yaml',
            name: 'OpenAPI YAML'
          }
        ]
      }
    });

    // Add OpenAPI JSON endpoint
    app.getHttpAdapter().get('/docs-json', (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="openapi.json"');
      res.send(JSON.stringify(document, null, 2));
    });

    // Alternative: YAML endpoint (optional)
    app.getHttpAdapter().get('/docs-yaml', (req, res) => {
      const yaml = require('js-yaml');
      res.setHeader('Content-Type', 'application/x-yaml');
      res.setHeader('Content-Disposition', 'attachment; filename="openapi.yaml"');
      res.send(yaml.dump(document));
    });

    loggerService.info('Swagger documentation available', {
      docsUrl: `http://localhost:${port}/docs`,
      jsonUrl: `http://localhost:${port}/docs-json`,
      yamlUrl: `http://localhost:${port}/docs-yaml`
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
    
    📋 API Documentation: http://localhost:${port}/docs
    📄 OpenAPI JSON: http://localhost:${port}/docs-json
    📄 OpenAPI YAML: http://localhost:${port}/docs-yaml
    🌐 Server: http://localhost:${port}
    🔍 Health Check: http://localhost:${port}/v1/health (à implémenter)
    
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