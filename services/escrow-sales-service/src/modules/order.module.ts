import { Module } from '@nestjs/common';

// Shared Module
import { SharedModule } from './shared.module';

// Application Layer - Order Use Cases
import { CreateOrderFromCartUseCase } from '../application/use-cases/orders/commands/create-order-from-cart.usecase';
import { GetOrderUseCase } from '../application/use-cases/orders/queries/get-order.usecase';
import { GetMyOrdersUseCase } from '../application/use-cases/orders/queries/get-my-orders.usecase';

// Infrastructure Layer - Controllers
import { OrderController } from '../infrastructure/controllers/order.controller';

// Infrastructure Layer - Repositories
import { PrismaOrderRepository } from '../infrastructure/repositories/prisma-order.repository';

// Application Ports
import { OrderRepository } from '../application/ports/order.repository';

// Tokens d'injection
import { ORDER_REPOSITORY } from '../application/common/injection-tokens';

@Module({
    imports: [
        SharedModule
    ],

    controllers: [
        OrderController
    ],

    providers: [
        // Repository
        {
            provide: ORDER_REPOSITORY,
            useClass: PrismaOrderRepository
        },

        // Use Cases - Orders
        CreateOrderFromCartUseCase,
        GetOrderUseCase,
        GetMyOrdersUseCase
    ],

    exports: [
        // Exporter les Use Cases pour appels inter-modules
        CreateOrderFromCartUseCase,
        GetOrderUseCase,
        GetMyOrdersUseCase,
        ORDER_REPOSITORY
    ]
})
export class OrderModule { }