import { Module } from '@nestjs/common';

import { SharedModule } from './shared.module';
import { EscrowModule } from './escrow.module';

// Repositories
import { PrismaDisputeRepository } from '../infrastructure/repositories/prisma-dispute.repository';

// Use Cases
import { OpenDisputeUseCase } from '../application/use-cases/disputes/commands/open-dispute.usecase';
import { AddEvidenceUseCase } from '../application/use-cases/disputes/commands/add-evidence.usecase';
import { AddUpdateUseCase } from '../application/use-cases/disputes/commands/add-update.usecase';
import { RequestModeratorUseCase } from '../application/use-cases/disputes/commands/request-moderator.usecase';
import { CloseDisputeByAgreementUseCase } from '../application/use-cases/disputes/commands/close-dispute-by-agreement.usecase';
import { ResolveDisputeUseCase } from '../application/use-cases/disputes/commands/resolve-dispute.usecase';
import { GetDisputeUseCase } from '../application/use-cases/disputes/queries/get-dispute.usecase';
import { ListDisputesUseCase } from '../application/use-cases/disputes/queries/list-disputes.usecase';

// Controller
import { DisputeController } from '../infrastructure/controllers/dispute.controller';

// Injection token
import { DISPUTE_REPOSITORY } from '../application/common/injection-tokens';

@Module({
    imports: [
        SharedModule,
        EscrowModule
    ],

    controllers: [
        DisputeController
    ],

    providers: [
        {
            provide: DISPUTE_REPOSITORY,
            useClass: PrismaDisputeRepository
        },

        // Use Cases
        OpenDisputeUseCase,
        AddEvidenceUseCase,
        AddUpdateUseCase,
        RequestModeratorUseCase,
        CloseDisputeByAgreementUseCase,
        ResolveDisputeUseCase,
        GetDisputeUseCase,
        ListDisputesUseCase
    ]
})
export class DisputeModule { }
