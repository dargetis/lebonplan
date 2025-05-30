import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaClient } from '../generated/prisma';

// Modules partagés
import { LoggingModule, CorrelationMiddleware } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';

// Application Layer
import { AddToCartUseCase } from './application/use-cases/commands/add-to-cart.usecase';
import { GetCartUseCase } from './application/use-cases/queries/get-cart.usecase';

// Infrastructure Layer
import { CartController } from './infrastructure/controllers/cart.controller';
import { PrismaCartRepository } from './infrastructure/repositories/prisma-cart.repository';
import { PrismaCouponRepository } from './infrastructure/repositories/prisma-coupon.repository';
import { HttpAnnounceService } from './infrastructure/services/http-announce.service';
import { MicroserviceAnnounceService } from './infrastructure/services/microservice-announce.service';

// Application Ports (interfaces)
import { CartRepository } from './application/ports/cart.repository';
import { CouponRepository } from './application/ports/coupon.repository';
import { AnnounceService } from './application/ports/announce.service';

// Tokens d'injection
import { CART_REPOSITORY, COUPON_REPOSITORY, ANNOUNCE_SERVICE } from './application/common/injection-tokens';
import { MockAnnounceService } from './infrastructure/services/mock-announce.service';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env'
    }),

    // Modules partagés
    LoggingModule.forRoot({
      service: 'escrow-sales-service',
      level: process.env.LOG_LEVEL as any || 'info',
      enableConsole: process.env.NODE_ENV !== 'production',
      enableFile: process.env.NODE_ENV === 'production',
      filePath: process.env.LOG_FILE_PATH || './logs/escrow-sales.log'
    }),

    // Kafka pour événements asynchrones
    KafkaModule.forProducer({
      clientId: process.env.KAFKA_CLIENT_ID || 'escrow-sales-service',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
      groupId: process.env.KAFKA_GROUP_ID || 'escrow-sales-group'
    })

    // TODO: Ajouter NestJS Microservices client pour announce-service
    // ClientsModule.register([
    //   {
    //     name: 'ANNOUNCE_SERVICE',
    //     transport: Transport.TCP,
    //     options: {
    //       host: process.env.ANNOUNCE_SERVICE_HOST || 'localhost',
    //       port: parseInt(process.env.ANNOUNCE_SERVICE_PORT || '3001')
    //     }
    //   }
    // ])
  ],

  controllers: [
    CartController
  ],

  providers: [
    // Database
    PrismaClient,

    // Repositories (Infrastructure → Application Ports)
    {
      provide: CART_REPOSITORY,
      useClass: PrismaCartRepository
    },
    {
      provide: COUPON_REPOSITORY,
      useClass: PrismaCouponRepository
    },

    // External Services (choisir l'implémentation)
    {
      provide: ANNOUNCE_SERVICE,
      useClass: process.env.USE_MICROSERVICES === 'true'
        ? MicroserviceAnnounceService
        : MockAnnounceService // HttpAnnounceService
    },

    // Use Cases
    AddToCartUseCase,
    GetCartUseCase
  ]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Appliquer le middleware de corrélation sur toutes les routes
    consumer
      .apply(CorrelationMiddleware)
      .forRoutes('*');
  }
}