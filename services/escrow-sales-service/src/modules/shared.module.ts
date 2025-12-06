import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaClient } from '@generated/prisma';
import { APP_GUARD } from '@nestjs/core';

// Modules partagés
import { LoggingModule } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { DataVerifier } from 'dverify';

// Guards d'authentification
import {
    DverifyAuthGuard,
    RolesGuard
} from '@lebonplan/shared-auth';

// Infrastructure Layer - Repositories
import { PrismaCartRepository } from '../infrastructure/repositories/prisma-cart.repository';
import { PrismaCouponRepository } from '../infrastructure/repositories/prisma-coupon.repository';
import { PrismaNegotiationRepository } from '../infrastructure/repositories/prisma-negotiation.repository';
import { PrismaMessageRepository } from '../infrastructure/repositories/prisma-message.repository';
import { PrismaConversationRepository } from '../infrastructure/repositories/prisma-conversation.repository';
import { PrismaMessageCouponRepository } from '../infrastructure/repositories/prisma-message-coupon.repository';
import { PrismaMessageNegotiationRepository } from '../infrastructure/repositories/prisma-message-negotiation.repository';

// Infrastructure Layer - Services
import { HttpAnnounceService } from '../infrastructure/services/http-announce.service';
import { MicroserviceAnnounceService } from '../infrastructure/services/microservice-announce.service';
import { MockAnnounceService } from '../infrastructure/services/mock-announce.service';
import { MockPaymentService } from '../infrastructure/services/mock-payment.service';
import { HttpPaymentService } from '../infrastructure/services/http-payment.service';
import { HttpLogisticsService } from '../infrastructure/services/http-logistics.service';

// Application Ports (interfaces)
import { CartRepository } from '../application/ports/cart.repository';
import { CouponRepository } from '../application/ports/coupon.repository';
import { AnnounceService } from '../application/ports/announce.service';
import { NegotiationRepository } from '../application/ports/negotiation.repository';
import { MessageRepository } from '../application/ports/message.repository';
import { ConversationRepository } from '../application/ports/conversation.repository';
import { MessageCouponRepository } from '../application/ports/message-coupon.repository';
import { MessageNegotiationRepository } from '../application/ports/message-negotiation.repository';
import { PaymentService } from '../application/ports/payment.service';
import { LogisticsService } from '../application/ports/logistics.service';

// Tokens d'injection
import {
    CART_REPOSITORY,
    ANNOUNCE_SERVICE,
    COUPON_REPOSITORY,
    NEGOTIATION_REPOSITORY,
    MESSAGE_REPOSITORY,
    CONVERSATION_REPOSITORY,
    MESSAGE_COUPON_REPOSITORY,
    MESSAGE_NEGOTIATION_REPOSITORY,
    PAYMENT_SERVICE,
    LOGISTICS_SERVICE
} from '../application/common/injection-tokens';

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

    providers: [
        // Configuration des guards d'authentification globaux
        {
            provide: APP_GUARD,
            useClass: DverifyAuthGuard,
        },
        {
            provide: APP_GUARD,
            useClass: RolesGuard,
        },

        // Provider pour DVerify (OBLIGATOIRE)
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
        {
            provide: CONVERSATION_REPOSITORY,
            useClass: PrismaConversationRepository
        },
        {
            provide: MESSAGE_COUPON_REPOSITORY,
            useClass: PrismaMessageCouponRepository
        },
        {
            provide: MESSAGE_NEGOTIATION_REPOSITORY,
            useClass: PrismaMessageNegotiationRepository
        },

        // External Services (choisir l'implémentation)
        {
            provide: ANNOUNCE_SERVICE,
            useClass: HttpAnnounceService // ✅ Vraie communication HTTP
            // Alternatives: MockAnnounceService (dev) ou MicroserviceAnnounceService (microservice)
        },

        // Payment Service (choisir l'implémentation)
        {
            provide: PAYMENT_SERVICE,
            useClass: HttpPaymentService // ✅ Vraie communication HTTP
            // Alternative: MockPaymentService pour développement
        },

        // Logistics Service
        {
            provide: LOGISTICS_SERVICE,
            useClass: HttpLogisticsService // ✅ Vraie communication HTTP
        }
    ],

    exports: [
        // Exporter pour utilisation dans autres modules
        PrismaClient,
        CART_REPOSITORY,
        COUPON_REPOSITORY,
        NEGOTIATION_REPOSITORY,
        MESSAGE_REPOSITORY,
        CONVERSATION_REPOSITORY,
        MESSAGE_COUPON_REPOSITORY,
        MESSAGE_NEGOTIATION_REPOSITORY,
        ANNOUNCE_SERVICE,
        PAYMENT_SERVICE,
        LOGISTICS_SERVICE,
        LoggingModule,
        KafkaModule,
        'DATA_VERIFIER'  // OBLIGATOIRE pour OptionalDverifyMiddleware
    ]
})
export class SharedModule { }