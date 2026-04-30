import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaClient } from '@generated/prisma';
import { APP_GUARD } from '@nestjs/core';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

// Modules partagés
import { LoggingModule } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { StorageModule } from '@lebonplan/shared-storage';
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
import { AnnounceHttpService } from '../infrastructure/services/announce.http.service';
import { PaymentKafkaService } from '../infrastructure/services/payment.kafka.service';
import { LogisticsKafkaService } from '../infrastructure/services/logistics.kafka.service';
import { PricingKafkaService } from '../infrastructure/services/pricing.kafka.service';
import { OrderPricingBreakdownService } from '../application/services/order-pricing-breakdown.service';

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
            enableConsole: true,
            enableFile: process.env.NODE_ENV === 'production',
            filePath: process.env.LOG_FILE_PATH || './logs/escrow-sales.log',
            rotation: { maxSize: '50m', maxFiles: '30d', compress: true }
        }),

        KafkaModule.forClients({
            config: {
                clientId: process.env.KAFKA_CLIENT_ID || 'escrow-sales-service',
                brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
                groupId: process.env.KAFKA_GROUP_ID || 'escrow-sales-group'
            },
            clients: [
                { name: 'KAFKA_DEFAULT_CLIENT', suffix: 'default' },
                { name: 'PAYMENTS_RPC_CLIENT', suffix: 'payments-rpc' },
                { name: 'LOGISTICS_RPC_CLIENT', suffix: 'logistics-rpc' },
                { name: 'ANNOUNCEMENTS_RPC_CLIENT', suffix: 'announcements-rpc' }
            ]
        }),

        StorageModule.forDisks({
            disks: [
                {
                    name: 'disputes-evidence',
                    driver: 's3',
                    bucket: process.env.MINIO_BUCKET_DISPUTES || 'disputes-evidence',
                    visibility: 'private',
                    endpoint: process.env.MINIO_ENDPOINT || '127.0.0.1',
                    port: Number(process.env.MINIO_PORT) || 9000,
                    useSSL: (process.env.MINIO_USE_SSL || 'false') === 'true',
                    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
                    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
                    autoCreateBucket: true
                }
            ]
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
        PrismaService,
        {
            provide: PrismaClient,
            useExisting: PrismaService,
        },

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

        // External Services
        {
            provide: ANNOUNCE_SERVICE,
            useClass: AnnounceHttpService
        },

        {
            provide: PAYMENT_SERVICE,
            useClass: PaymentKafkaService
        },

        {
            provide: LOGISTICS_SERVICE,
            useClass: LogisticsKafkaService
        },

        PricingKafkaService,
        OrderPricingBreakdownService,
    ],

    exports: [
        // Exporter pour utilisation dans autres modules
        PrismaClient,
        PrismaService,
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
        PricingKafkaService,
        OrderPricingBreakdownService,
        LoggingModule,
        KafkaModule,
        'DATA_VERIFIER'  // OBLIGATOIRE pour OptionalDverifyMiddleware
    ]
})
export class SharedModule { }
