import {
    Controller,
    Post,
    Get,
    Patch,
    Body,
    Param,
    Query,
    HttpCode,
    HttpStatus,
    HttpException,
    Req,
    UseInterceptors,
    UploadedFile
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth,
    ApiParam,
    ApiQuery,
    ApiConsumes,
    ApiBody
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';

import { OpenDisputeUseCase } from '../../application/use-cases/disputes/commands/open-dispute.usecase';
import { OpenDisputeCommand } from '../../application/use-cases/disputes/commands/open-dispute.command';
import { AddEvidenceUseCase } from '../../application/use-cases/disputes/commands/add-evidence.usecase';
import {
    AddDisputeEvidenceCommand as AddEvidenceCommand,
    DisputeEvidenceUploadFile
} from '../../application/use-cases/disputes/commands/add-evidence.command';
import { AddUpdateUseCase } from '../../application/use-cases/disputes/commands/add-update.usecase';
import { AddDisputeUpdateCommand as AddUpdateCommand } from '../../application/use-cases/disputes/commands/add-update.command';
import { RequestModeratorUseCase } from '../../application/use-cases/disputes/commands/request-moderator.usecase';
import { RequestModeratorCommand } from '../../application/use-cases/disputes/commands/request-moderator.command';
import { CloseDisputeByAgreementUseCase } from '../../application/use-cases/disputes/commands/close-dispute-by-agreement.usecase';
import { CloseDisputeByAgreementCommand } from '../../application/use-cases/disputes/commands/close-dispute-by-agreement.command';
import { ResolveDisputeUseCase } from '../../application/use-cases/disputes/commands/resolve-dispute.usecase';
import { ResolveDisputeCommand } from '../../application/use-cases/disputes/commands/resolve-dispute.command';
import { GetDisputeUseCase } from '../../application/use-cases/disputes/queries/get-dispute.usecase';
import { GetDisputeQuery } from '../../application/use-cases/disputes/queries/get-dispute.query';
import { ListDisputesUseCase } from '../../application/use-cases/disputes/queries/list-disputes.usecase';
import { ListDisputesQuery } from '../../application/use-cases/disputes/queries/list-disputes.query';

import { OpenDisputeRequest } from '../dto/requests/open-dispute.request';
import { AddUpdateRequest } from '../dto/requests/add-update.request';
import { ResolveDisputeRequest } from '../dto/requests/resolve-dispute.request';

@ApiTags('Disputes')
@ApiBearerAuth('access-token')
@Controller()
export class DisputeController {
    constructor(
        private readonly openDisputeUseCase: OpenDisputeUseCase,
        private readonly addEvidenceUseCase: AddEvidenceUseCase,
        private readonly addUpdateUseCase: AddUpdateUseCase,
        private readonly requestModeratorUseCase: RequestModeratorUseCase,
        private readonly closeDisputeByAgreementUseCase: CloseDisputeByAgreementUseCase,
        private readonly resolveDisputeUseCase: ResolveDisputeUseCase,
        private readonly getDisputeUseCase: GetDisputeUseCase,
        private readonly listDisputesUseCase: ListDisputesUseCase,
        private readonly logger: LoggerService
    ) { }

    // ─── Ouvrir un litige ──────────────────────────────────────────────────────

    @Post('escrows/:escrowId/dispute')
    @ApiOperation({ summary: 'Ouvrir un litige (acheteur uniquement, escrow UNDER_REVIEW)' })
    @ApiParam({ name: 'escrowId', type: String })
    @ApiResponse({ status: 201, description: 'Litige ouvert' })
    async openDispute(
        @Param('escrowId') escrowId: string,
        @Body() body: OpenDisputeRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const result = await this.openDisputeUseCase.execute(
            new OpenDisputeCommand(escrowId, String(user.id), body.description)
        );

        if (result.isFailure) {
            throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
        }
        return result.value;
    }

    // ─── Ajouter une preuve ────────────────────────────────────────────────────

    @Post('disputes/:id/evidence')
    @UseInterceptors(FileInterceptor('file'))
    @ApiConsumes('multipart/form-data')
    @ApiOperation({ summary: 'Ajouter une preuve (acheteur, vendeur ou admin)' })
    @ApiParam({ name: 'id', type: String })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: { type: 'string', format: 'binary' },
                label: { type: 'string' }
            },
            required: ['file']
        }
    })
    async addEvidence(
        @Param('id') disputeId: string,
        @UploadedFile() file: DisputeEvidenceUploadFile,
        @Body('label') label: string | undefined,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        if (!file) {
            throw new HttpException('File is required', HttpStatus.BAD_REQUEST);
        }

        const actorRole = this.resolveRole(user);

        const result = await this.addEvidenceUseCase.execute(
            new AddEvidenceCommand(disputeId, String(user.id), actorRole, file, label)
        );

        if (result.isFailure) {
            throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
        }
        return result.value;
    }

    // ─── Ajouter une mise à jour ───────────────────────────────────────────────

    @Post('disputes/:id/updates')
    @ApiOperation({ summary: 'Ajouter une mise à jour texte (acheteur, vendeur ou admin)' })
    @ApiParam({ name: 'id', type: String })
    async addUpdate(
        @Param('id') disputeId: string,
        @Body() body: AddUpdateRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const actorRole = this.resolveRole(user);

        const result = await this.addUpdateUseCase.execute(
            new AddUpdateCommand(disputeId, String(user.id), actorRole, body.richText)
        );

        if (result.isFailure) {
            throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
        }
        return result.value;
    }

    // ─── Demander un modérateur ────────────────────────────────────────────────

    @Post('disputes/:id/request-moderator')
    @ApiOperation({ summary: 'Demander l\'intervention d\'un modérateur (acheteur ou vendeur)' })
    @ApiParam({ name: 'id', type: String })
    async requestModerator(
        @Param('id') disputeId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const actorRole = this.resolveRole(user);
        if (actorRole === 'admin') {
            throw new HttpException('Admins cannot request a moderator', HttpStatus.FORBIDDEN);
        }

        const result = await this.requestModeratorUseCase.execute(
            new RequestModeratorCommand(disputeId, String(user.id), actorRole as 'buyer' | 'seller')
        );

        if (result.isFailure) {
            throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
        }
        return result.value;
    }

    // ─── Clôturer par accord ──────────────────────────────────────────────────

    @Post('disputes/:id/close')
    @ApiOperation({ summary: 'Clôturer le litige par accord mutuel (acheteur uniquement, statut OPEN)' })
    @ApiParam({ name: 'id', type: String })
    async closeByAgreement(
        @Param('id') disputeId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const result = await this.closeDisputeByAgreementUseCase.execute(
            new CloseDisputeByAgreementCommand(disputeId, String(user.id))
        );

        if (result.isFailure) {
            throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
        }
        return result.value;
    }

    // ─── Résoudre (admin) ─────────────────────────────────────────────────────

    @Patch('disputes/:id/resolve')
    @ApiOperation({ summary: 'Résoudre un litige (admin uniquement)' })
    @ApiParam({ name: 'id', type: String })
    async resolveDispute(
        @Param('id') disputeId: string,
        @Body() body: ResolveDisputeRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const isAdmin = this.isAdmin(user);
        if (!isAdmin) {
            throw new HttpException('Admin access required', HttpStatus.FORBIDDEN);
        }

        const result = await this.resolveDisputeUseCase.execute(
            new ResolveDisputeCommand(
                disputeId,
                String(user.id),
                body.resolution,
                body.refundAmount,
                body.resolutionNote
            )
        );

        if (result.isFailure) {
            throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
        }
        return result.value;
    }

    // ─── Obtenir un litige ────────────────────────────────────────────────────

    @Get('disputes/:id')
    @ApiOperation({ summary: 'Obtenir un litige par ID (acheteur, vendeur ou admin)' })
    @ApiParam({ name: 'id', type: String })
    async getDispute(
        @Param('id') disputeId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const actorRole = this.resolveRole(user);

        const result = await this.getDisputeUseCase.execute(
            new GetDisputeQuery(disputeId, String(user.id), actorRole)
        );

        if (result.isFailure) {
            const status = result.error === 'Dispute not found' ? HttpStatus.NOT_FOUND
                : result.error === 'Access denied' ? HttpStatus.FORBIDDEN
                : HttpStatus.BAD_REQUEST;
            throw new HttpException(result.error, status);
        }
        return result.value;
    }

    // ─── Obtenir le litige d'un escrow ────────────────────────────────────────

    @Get('escrows/:escrowId/dispute')
    @ApiOperation({ summary: 'Obtenir le litige associé à un escrow' })
    @ApiParam({ name: 'escrowId', type: String })
    async getDisputeByEscrow(
        @Param('escrowId') escrowId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const actorRole = this.resolveRole(user);

        const result = await this.getDisputeUseCase.getByEscrowId(escrowId, String(user.id), actorRole);

        if (result.isFailure) {
            const status = result.error === 'No dispute found for this escrow' ? HttpStatus.NOT_FOUND
                : result.error === 'Access denied' ? HttpStatus.FORBIDDEN
                : HttpStatus.BAD_REQUEST;
            throw new HttpException(result.error, status);
        }
        return result.value;
    }

    // ─── Presigned URL pour une preuve ────────────────────────────────────────

    @Get('disputes/:id/evidence/:index/url')
    @ApiOperation({ summary: 'Obtenir une URL temporaire (~1h) pour accéder à une preuve' })
    @ApiParam({ name: 'id', type: String })
    @ApiParam({ name: 'index', type: Number })
    async getEvidenceUrl(
        @Param('id') disputeId: string,
        @Param('index') index: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        const actorRole = this.resolveRole(user);

        const result = await this.getDisputeUseCase.getEvidencePresignedUrl(
            disputeId,
            parseInt(index, 10),
            String(user.id),
            actorRole
        );

        if (result.isFailure) {
            const status = result.error === 'Dispute not found' ? HttpStatus.NOT_FOUND
                : result.error === 'Access denied' ? HttpStatus.FORBIDDEN
                : HttpStatus.BAD_REQUEST;
            throw new HttpException(result.error, status);
        }
        return { url: result.value };
    }

    // ─── Liste des litiges (admin) ────────────────────────────────────────────

    @Get('admin/disputes')
    @ApiOperation({ summary: 'Lister tous les litiges avec filtres (admin uniquement)' })
    @ApiQuery({ name: 'status', required: false })
    @ApiQuery({ name: 'buyerId', required: false })
    @ApiQuery({ name: 'sellerId', required: false })
    @ApiQuery({ name: 'orderId', required: false })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async listDisputes(
        @Query('status') status: string | undefined,
        @Query('buyerId') buyerId: string | undefined,
        @Query('sellerId') sellerId: string | undefined,
        @Query('orderId') orderId: string | undefined,
        @Query('page') page = '1',
        @Query('limit') limit = '20',
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ) {
        if (!this.isAdmin(user)) {
            throw new HttpException('Admin access required', HttpStatus.FORBIDDEN);
        }

        const result = await this.listDisputesUseCase.execute(
            new ListDisputesQuery(status, buyerId, sellerId, orderId, parseInt(page, 10), parseInt(limit, 10))
        );

        if (result.isFailure) {
            throw new HttpException(result.error, HttpStatus.INTERNAL_SERVER_ERROR);
        }
        return result.value;
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    private isAdmin(user: AuthPayload): boolean {
        return user.roles?.some((role: any) => role.roleName === 'admin') || user.roles?.includes('admin') || false;
    }

    private resolveRole(user: AuthPayload): 'buyer' | 'seller' | 'admin' {
        if (this.isAdmin(user)) return 'admin';
        // Use cases determine buyer/seller role from dispute.buyerId/sellerId comparison
        // The value returned here is a non-admin marker; 'buyer' is the fallback
        return 'buyer';
    }
}
