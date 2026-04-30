import { Module } from '@nestjs/common';

// Shared Module
import { SharedModule } from './shared.module';

// Application Layer - Negotiation Use Cases
import { StartNegotiationUseCase } from '../application/use-cases/negotiations/commands/start-negotiation.usecase';
import { GetNegotiationUseCase } from '../application/use-cases/negotiations/queries/get-negotiation.usecase';
import { GetUserNegotiationsUseCase } from '../application/use-cases/negotiations/queries/get-user-negotiations.usecase';
import { GetNegotiationStatusUseCase } from '../application/use-cases/negotiations/queries/get-negotiation-status.usecase';

// Application Layer - Conversation Use Cases  
import { StartConversationUseCase } from '../application/use-cases/conversations/commands/start-conversation.usecase';
import { ArchiveConversationUseCase } from '../application/use-cases/conversations/commands/archive-conversation.usecase';
import { MarkConversationReadUseCase } from '../application/use-cases/conversations/commands/mark-conversation-read.usecase';
import { GetConversationUseCase } from '../application/use-cases/conversations/queries/get-conversation.usecase';
import { GetUserConversationsUseCase } from '../application/use-cases/conversations/queries/get-user-conversations.usecase';

// Application Layer - Messages Use Cases
import { SendConversationMessageUseCase } from '../application/use-cases/conversations/commands/send-conversation-message.usecase';
import { GetConversationMessagesUseCase } from '../application/use-cases/conversations/queries/get-conversation-messages.usecase';

// Application Layer - Negotiation Coupons Use Cases
import { CreateNegotiationCouponUseCase } from '../application/use-cases/negotiations/commands/create-negotiation-coupon.usecase';
import { UpdateNegotiationCouponUseCase } from '../application/use-cases/negotiations/commands/update-negotiation-coupon.usecase';
import { GetNegotiationCouponUseCase } from '../application/use-cases/negotiations/queries/get-negotiation-coupon.usecase';

// Infrastructure Layer - Controllers
import { NegotiationController } from '../infrastructure/controllers/negotiation.controller';
import { ConversationController } from '../infrastructure/controllers/conversation.controller';
import { MessageController } from '../infrastructure/controllers/message.controller';
import { NegotiationCouponController } from '../infrastructure/controllers/negotiation-coupon.controller';

@Module({
    imports: [
        SharedModule
    ],

    controllers: [
        NegotiationController,
        ConversationController,
        MessageController,
        NegotiationCouponController
    ],

    providers: [
        // Use Cases - Negotiations
        StartNegotiationUseCase,
        GetNegotiationUseCase,
        GetUserNegotiationsUseCase,
        GetNegotiationStatusUseCase,

        // Use Cases - Conversations
        StartConversationUseCase,
        ArchiveConversationUseCase,
        MarkConversationReadUseCase,
        GetConversationUseCase,
        GetUserConversationsUseCase,

        // Use Cases - Messages
        SendConversationMessageUseCase,
        GetConversationMessagesUseCase,

        // Use Cases - Negotiation Coupons
        CreateNegotiationCouponUseCase,
        UpdateNegotiationCouponUseCase,
        GetNegotiationCouponUseCase,
    ],

    exports: [
        // Exporter les Use Cases pour appels inter-modules
        StartNegotiationUseCase,
        GetNegotiationUseCase,
        GetUserNegotiationsUseCase,
        GetNegotiationStatusUseCase,
        StartConversationUseCase,
        ArchiveConversationUseCase,
        MarkConversationReadUseCase,
        GetConversationUseCase,
        GetUserConversationsUseCase,
        SendConversationMessageUseCase,
        GetConversationMessagesUseCase,
        CreateNegotiationCouponUseCase,
        UpdateNegotiationCouponUseCase,
        GetNegotiationCouponUseCase
    ]
})
export class NegotiationModule { }
