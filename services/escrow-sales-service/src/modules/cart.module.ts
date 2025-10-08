import { Module } from '@nestjs/common';

// Shared Module
import { SharedModule } from './shared.module';

// Application Layer - Cart Use Cases
import { AddToCartUseCase } from '../application/use-cases/cart/commands/add-to-cart.usecase';
import { GetCartUseCase } from '../application/use-cases/cart/queries/get-cart.usecase';
import { RemoveCartItemUseCase } from '../application/use-cases/cart/commands/remove-cart-item.usecase';
import { ClearCartUseCase } from '../application/use-cases/cart/commands/clear-cart.usecase';

// Infrastructure Layer - Controllers
import { CartController } from '../infrastructure/controllers/cart.controller';

@Module({
    imports: [
        SharedModule
    ],

    controllers: [
        CartController
    ],

    providers: [
        // Use Cases - Cart
        AddToCartUseCase,
        GetCartUseCase,
        RemoveCartItemUseCase,
        ClearCartUseCase
    ],

    exports: [
        // Exporter les Use Cases pour appels inter-modules
        AddToCartUseCase,
        GetCartUseCase,
        RemoveCartItemUseCase,
        ClearCartUseCase
    ]
})
export class CartModule { }