import { Module } from '@nestjs/common';

// Shared Module
import { SharedModule } from './shared.module';

// Import du module Escrow
import { EscrowModule } from './escrow.module';

// Application Layer - Order Use Cases
import { CreateOrderFromCartUseCase } from '../application/use-cases/orders/commands/create-order-from-cart.usecase';
import { StartPaymentRequestUseCase } from '../application/use-cases/orders/commands/start-payment-request.usecase';
import { ConfirmPaymentUseCase } from '../application/use-cases/orders/commands/confirm-payment.usecase';
import { ConfirmDeliveryUseCase } from '../application/use-cases/orders/commands/confirm-delivery.usecase';
import { GetOrderUseCase } from '../application/use-cases/orders/queries/get-order.usecase';
import { GetMyOrdersUseCase } from '../application/use-cases/orders/queries/get-my-orders.usecase';
import { GetMySalesUseCase } from '../application/use-cases/orders/queries/get-my-sales.usecase';
import { GetSaleByOrderUseCase } from '../application/use-cases/orders/queries/get-sale-by-order.usecase';

// Infrastructure Layer - Event Handlers
import { PaymentEventHandler } from '../infrastructure/event-handlers/payment.event-handler';

// Infrastructure Layer - Controllers
import { OrderController } from '../infrastructure/controllers/order.controller';
import { OrderAdminController } from '../infrastructure/controllers/order-admin.controller';
import { DashboardController } from '../infrastructure/controllers/dashboard.controller';

// Infrastructure Layer - Repositories
import { PrismaOrderRepository } from '../infrastructure/repositories/prisma-order.repository';

// Application Ports
import { OrderRepository } from '../application/ports/order.repository';

// Tokens d'injection
import { ORDER_REPOSITORY } from '../application/common/injection-tokens';

@Module({
    imports: [
        SharedModule,
        EscrowModule // Import pour pouvoir utiliser CreateEscrowUseCase
    ],

    controllers: [
        OrderController,
        OrderAdminController,
        DashboardController,

        // Event Handlers - Payment
        PaymentEventHandler
    ],

    providers: [
        // Repository
        {
            provide: ORDER_REPOSITORY,
            useClass: PrismaOrderRepository
        },

        // Use Cases - Orders
        CreateOrderFromCartUseCase,
        StartPaymentRequestUseCase,
        ConfirmPaymentUseCase,
        ConfirmDeliveryUseCase,
        GetOrderUseCase,
        GetMyOrdersUseCase,
        GetMySalesUseCase,
        GetSaleByOrderUseCase,
    ],

    exports: [
        // Exporter les Use Cases pour appels inter-modules
        CreateOrderFromCartUseCase,
        StartPaymentRequestUseCase,
        ConfirmPaymentUseCase,
        ConfirmDeliveryUseCase,
        GetOrderUseCase,
        GetMyOrdersUseCase,
        GetMySalesUseCase,
        GetSaleByOrderUseCase,
        ORDER_REPOSITORY,
    ]
})
export class OrderModule { }
