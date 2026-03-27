import { Module } from '@nestjs/common';

// Shared Module
import { SharedModule } from './shared.module';

// Application Layer - Escrow Use Cases
import { CreateEscrowUseCase } from '../application/use-cases/escrows/commands/create-escrow.usecase';

// Infrastructure Layer - Event Handlers
import { LogisticsEventHandler } from '../infrastructure/event-handlers/logistics.event-handler';

// Infrastructure Layer - Repositories
import { PrismaEscrowRepository } from '../infrastructure/repositories/prisma-escrow.repository';
import { PrismaOrderRepository } from '../infrastructure/repositories/prisma-order.repository';

// Infrastructure Layer - Services
import { PaymentMockService } from '../infrastructure/services/payment.mock.service';

// Application Ports

// Tokens d'injection
import { ESCROW_REPOSITORY, ORDER_REPOSITORY, PAYMENT_SERVICE } from '../application/common/injection-tokens';

@Module({
    imports: [
        SharedModule
    ],

    controllers: [
        // Event Handlers - Logistics
        LogisticsEventHandler
    ],

    providers: [
        // Repositories
        {
            provide: ESCROW_REPOSITORY,
            useClass: PrismaEscrowRepository
        },
        {
            provide: ORDER_REPOSITORY,
            useClass: PrismaOrderRepository
        },

        // Services externes
        {
            provide: PAYMENT_SERVICE,
            useClass: PaymentMockService
        },

        // Use Cases - Escrows
        CreateEscrowUseCase,
    ],

    exports: [
        // Exporter les Use Cases pour appels inter-modules
        CreateEscrowUseCase,
        ESCROW_REPOSITORY,
        ORDER_REPOSITORY,
        PAYMENT_SERVICE,
    ]
})
export class EscrowModule { }
