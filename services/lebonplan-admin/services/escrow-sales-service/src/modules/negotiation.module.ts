import { Module } from '@nestjs/common';

// Shared Module
import { SharedModule } from './shared.module';

// Application Layer - Negotiation Use Cases
import { StartNegotiationUseCase } from '../application/use-cases/negotiations/commands/start-negotiation.usecase';
import { GetNegotiationUseCase } from '../application/use-cases/negotiations/queries/get-negotiation.usecase';
import { GetUserNegotiationsUseCase } from '../application/use-cases/negotiations/queries/get-user-negotiations.usecase';
import { GetNegotiationStatusUseCase } from '../application/use-cases/negotiations/queries/get-negotiation-status.usecase';

// Application Layer - Messages Use Cases
import { SendMessageUseCase } from '../application/use-cases/negotiations/commands/send-message.usecase';
import { GetMessagesUseCase } from '../application/use-cases/negotiations/queries/get-messages.usecase';

// Application Layer - Negotiation Coupons Use Cases
import { CreateNegotiationCouponUseCase } from '../application/use-cases/negotiations/commands/create-negotiation-coupon.usecase';
import { GetNegotiationCouponUseCase } from '../application/use-cases/negotiations/queries/get-negotiation-coupon.usecase';

// Infrastructure Layer - Controllers
import { NegotiationController } from '../infrastructure/controllers/negotiation.controller';
import { MessageController } from '../infrastructure/controllers/message.controller';
import { NegotiationCouponController } from '../infrastructure/controllers/negotiation-coupon.controller';

@Module({
    imports: [
        SharedModule
    ],

    controllers: [
        NegotiationController,
        MessageController,
        NegotiationCouponController
    ],

    providers: [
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
    ],

    exports: [
        // Exporter les Use Cases pour appels inter-modules
        StartNegotiationUseCase,
        GetNegotiationUseCase,
        GetUserNegotiationsUseCase,
        GetNegotiationStatusUseCase,
        SendMessageUseCase,
        GetMessagesUseCase,
        CreateNegotiationCouponUseCase,
        GetNegotiationCouponUseCase
    ]
})
export class NegotiationModule { }