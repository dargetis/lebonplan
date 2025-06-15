import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaClient } from '../generated/prisma';
import { APP_GUARD } from '@nestjs/core';

// Modules partagés
import { LoggingModule, CorrelationMiddleware } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { DataVerifier } from 'dverify';

// 🔥 CORRECTION : Import des guards d'authentification
import {
  DverifyAuthGuard,
  RolesGuard,
  OptionalDverifyMiddleware
} from '@lebonplan/shared-auth';

// Application Layer - Cart
import { AddToCartUseCase } from './application/use-cases/cart/commands/add-to-cart.usecase';
import { GetCartUseCase } from './application/use-cases/cart/queries/get-cart.usecase';
import { RemoveCartItemUseCase } from './application/use-cases/cart/commands/remove-cart-item.usecase';

// Application Layer - Negotiations
import { StartNegotiationUseCase } from './application/use-cases/negotiations/commands/start-negotiation.usecase';
import { GetNegotiationUseCase } from './application/use-cases/negotiations/queries/get-negotiation.usecase';
import { GetUserNegotiationsUseCase } from './application/use-cases/negotiations/queries/get-user-negotiations.usecase';
import { GetNegotiationStatusUseCase } from './application/use-cases/negotiations/queries/get-negotiation-status.usecase';

// Application Layer - Messages
import { SendMessageUseCase } from './application/use-cases/negotiations/commands/send-message.usecase';
import { GetMessagesUseCase } from './application/use-cases/negotiations/queries/get-messages.usecase';

// Application Layer - Negotiation Coupons
import { CreateNegotiationCouponUseCase } from './application/use-cases/negotiations/commands/create-negotiation-coupon.usecase';
import { GetNegotiationCouponUseCase } from './application/use-cases/negotiations/queries/get-negotiation-coupon.usecase';

// Infrastructure Layer - Controllers
import { CartController } from './infrastructure/controllers/cart.controller';
import { NegotiationController } from './infrastructure/controllers/negotiation.controller';
import { MessageController } from './infrastructure/controllers/message.controller';
import { NegotiationCouponController } from './infrastructure/controllers/negotiation-coupon.controller';

// Infrastructure Layer - Repositories
import { PrismaCartRepository } from './infrastructure/repositories/prisma-cart.repository';
import { PrismaCouponRepository } from './infrastructure/repositories/prisma-coupon.repository';
import { PrismaNegotiationRepository } from './infrastructure/repositories/prisma-negotiation.repository';
import { PrismaMessageRepository } from './infrastructure/repositories/prisma-message.repository';

// Infrastructure Layer - Services
import { HttpAnnounceService } from './infrastructure/services/http-announce.service';
import { MicroserviceAnnounceService } from './infrastructure/services/microservice-announce.service';
import { MockAnnounceService } from './infrastructure/services/mock-announce.service';

// Application Ports (interfaces)
import { CartRepository } from './application/ports/cart.repository';
import { CouponRepository } from './application/ports/coupon.repository';
import { AnnounceService } from './application/ports/announce.service';
import { NegotiationRepository } from './application/ports/negotiation.repository';
import { MessageRepository } from './application/ports/message.repository';

// Tokens d'injection
import {
  CART_REPOSITORY,
  ANNOUNCE_SERVICE,
  COUPON_REPOSITORY,
  NEGOTIATION_REPOSITORY,
  MESSAGE_REPOSITORY
} from './application/common/injection-tokens';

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
      brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
      groupId: process.env.KAFKA_GROUP_ID || 'escrow-sales-group'
    })
  ],

  controllers: [
    CartController,
    NegotiationController,
    MessageController,
    NegotiationCouponController
  ],

  providers: [
    // 🔥 CORRECTION : Configuration des guards d'authentification globaux
    {
      provide: APP_GUARD,
      useClass: DverifyAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },

    // 🔥 AJOUT : Provider pour DVerify (OBLIGATOIRE)
    {
      provide: 'DATA_VERIFIER',
      useClass: DataVerifier,
    },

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
    {
      provide: NEGOTIATION_REPOSITORY,
      useClass: PrismaNegotiationRepository
    },
    {
      provide: MESSAGE_REPOSITORY,
      useClass: PrismaMessageRepository
    },

    // External Services (choisir l'implémentation)
    {
      provide: ANNOUNCE_SERVICE,
      useClass: MockAnnounceService // Temporairement le mock
      // Alternatives: HttpAnnounceService ou MicroserviceAnnounceService
    },

    // Use Cases - Cart
    AddToCartUseCase,
    GetCartUseCase,
    RemoveCartItemUseCase,

    // Use Cases - Negotiations
    StartNegotiationUseCase,
    GetNegotiationUseCase,
    GetUserNegotiationsUseCase,
    GetNegotiationStatusUseCase,

    // Use Cases - Messages
    SendMessageUseCase,
    GetMessagesUseCase,

    // Use Cases - Negotiation Coupons
    CreateNegotiationCouponUseCase,
    GetNegotiationCouponUseCase
  ]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // 🔥 CORRECTION : Appliquer les middlewares d'authentification
    consumer
      .apply(CorrelationMiddleware)
      .forRoutes('*');

    consumer
      .apply(OptionalDverifyMiddleware)
      .forRoutes('*');
  }
}