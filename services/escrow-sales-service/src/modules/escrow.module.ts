import { Module } from '@nestjs/common';

// Shared Module
import { SharedModule } from './shared.module';

// Application Layer - Escrow Use Cases
import { CreateEscrowUseCase } from '../application/use-cases/escrows/commands/create-escrow.usecase';
import { ConfirmShippingUseCase } from '../application/use-cases/escrows/commands/confirm-shipping.usecase';
import { ConfirmDeliveryUseCase } from '../application/use-cases/escrows/commands/confirm-delivery.usecase';
import { SendMoneyToSellerUseCase } from '../application/use-cases/escrows/commands/send-money-to-seller.usecase';

// Infrastructure Layer - Event Handlers
import { LogisticsEventHandler } from '../infrastructure/event-handlers/logistics.event-handler';

// Infrastructure Layer - Repositories
import { PrismaEscrowRepository } from '../infrastructure/repositories/prisma-escrow.repository';
import { PrismaOrderRepository } from '../infrastructure/repositories/prisma-order.repository';

// Infrastructure Layer - Services
import { MockLogisticsService } from '../infrastructure/services/mock-logistics.service';
import { MockPaymentService } from '../infrastructure/services/mock-payment.service';

// Application Ports
import { EscrowRepository } from '../application/ports/escrow.repository';
import { OrderRepository } from '../application/ports/order.repository';
import { LogisticsService } from '../application/ports/logistics.service';
import { PaymentService } from '../application/ports/payment.service';

// Tokens d'injection
import { ESCROW_REPOSITORY, ORDER_REPOSITORY, LOGISTICS_SERVICE, PAYMENT_SERVICE } from '../application/common/injection-tokens';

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
            provide: LOGISTICS_SERVICE,
            useClass: MockLogisticsService
        },
        {
            provide: PAYMENT_SERVICE,
            useClass: MockPaymentService
        },

        // Use Cases - Escrows
        CreateEscrowUseCase,
        ConfirmShippingUseCase,
        ConfirmDeliveryUseCase,
        SendMoneyToSellerUseCase,
    ],

    exports: [
        // Exporter les Use Cases pour appels inter-modules
        CreateEscrowUseCase,
        ConfirmShippingUseCase,
        ConfirmDeliveryUseCase,
        SendMoneyToSellerUseCase,
        ESCROW_REPOSITORY,
        ORDER_REPOSITORY,
        LOGISTICS_SERVICE,
        PAYMENT_SERVICE,
    ]
})
export class EscrowModule { }