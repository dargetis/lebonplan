import { Module } from '@nestjs/common';

// Shared Module
import { SharedModule } from './shared.module';

// Application Layer - Escrow Use Cases
import { CreateEscrowUseCase } from '../application/use-cases/escrows/commands/create-escrow.usecase';

// Infrastructure Layer - Event Handlers
import { LogisticsEventHandler } from '../infrastructure/event-handlers/logistics.event-handler';
import { EscrowSettlementEventHandler } from '../infrastructure/event-handlers/escrow-settlement.event-handler';
import { EscrowSettlementScheduler } from '../infrastructure/schedulers/escrow-settlement.scheduler';
import { OrderCompletedEventPublisher } from '../infrastructure/services/order-completed-event.publisher';

// Infrastructure Layer - Repositories
import { PrismaEscrowRepository } from '../infrastructure/repositories/prisma-escrow.repository';
import { PrismaOrderRepository } from '../infrastructure/repositories/prisma-order.repository';

// Application Ports

// Tokens d'injection
import { ESCROW_REPOSITORY, ORDER_REPOSITORY } from '../application/common/injection-tokens';

@Module({
    imports: [
        SharedModule
    ],

    controllers: [
        // Event Handlers - Logistics
        LogisticsEventHandler,
        EscrowSettlementEventHandler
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
        // Use Cases - Escrows
        CreateEscrowUseCase,
        EscrowSettlementScheduler,
        OrderCompletedEventPublisher,
    ],

    exports: [
        // Exporter les Use Cases pour appels inter-modules
        CreateEscrowUseCase,
        ESCROW_REPOSITORY,
        ORDER_REPOSITORY,
        OrderCompletedEventPublisher,
    ]
})
export class EscrowModule { }
