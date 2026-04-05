import {
  BadRequestException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  Body,
  Query,
  Param,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthPayload, CurrentUser, Roles } from '@lebonplan/shared-auth';
import { TransportedHttpSnapshot } from '@lebonplan/shared-http';
import { GetWalletUseCase } from '../application/use-cases/get-wallet.use-case';
import { GetTransactionsUseCase } from '../application/use-cases/get-transactions.use-case';
import { RequestCashoutUseCase } from '../application/use-cases/request-cashout.use-case';
import { ActorOwnerResolutionService } from '../application/services/actor-owner-resolution.service';
import { TransactionsResponseDto } from '../application/dto/transaction.dto';
import { OwnerType } from '../domain/enums/owner-type.enum';
import {
  CashoutResponseDto,
  CreateCashoutRequestDto,
  WalletSummaryDto,
} from '../application/dto/wallet.dto';
import type { Response } from 'express';

@Controller('wallets')
@ApiTags('Wallets')
@ApiBearerAuth('access-token')
export class WalletsController {
  constructor(
    private readonly getWalletUseCase: GetWalletUseCase,
    private readonly getTransactionsUseCase: GetTransactionsUseCase,
    private readonly requestCashoutUseCase: RequestCashoutUseCase,
    private readonly actorOwnerResolutionService: ActorOwnerResolutionService,
  ) {}

  @Get('me')
  @Roles('user')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get my wallet summary' })
  @ApiResponse({ status: 200, type: WalletSummaryDto })
  async getMyWallet(@CurrentUser() user: AuthPayload): Promise<WalletSummaryDto> {
    return this.getWalletUseCase.execute('USER', String(user.id));
  }

  @Get('me/transactions')
  @Roles('user')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get my wallet transaction history' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiResponse({ status: 200, type: TransactionsResponseDto })
  async getMyWalletTransactions(
    @CurrentUser() user: AuthPayload,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<TransactionsResponseDto> {
    return this.getTransactionsUseCase.execute('USER', String(user.id), {
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Get('owners/:ownerType/:ownerId')
  @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a wallet summary for a given owner' })
  @ApiResponse({ status: 200, type: WalletSummaryDto })
  async getOwnerWallet(
    @Param('ownerType') ownerType: string,
    @Param('ownerId') ownerId: string,
  ): Promise<WalletSummaryDto> {
    return this.getWalletUseCase.execute(ownerType, ownerId);
  }

  @Get('owners/:ownerType/:ownerId/transactions')
  @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get wallet transactions for a given owner' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiResponse({ status: 200, type: TransactionsResponseDto })
  async getOwnerWalletTransactions(
    @Param('ownerType') ownerType: string,
    @Param('ownerId') ownerId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<TransactionsResponseDto> {
    return this.getTransactionsUseCase.execute(ownerType, ownerId, {
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Post('me/cashouts')
  @Roles('user')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request a cashout from my wallet' })
  @ApiResponse({ status: 201, type: CashoutResponseDto })
  async requestMyCashout(
    @CurrentUser() user: AuthPayload,
    @Body() body: CreateCashoutRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CashoutResponseDto> {
    return this.requestCashout('USER', String(user.id), body, res);
  }

  @Get('me/agency')
  @Roles('agency_owner')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get my agency wallet summary' })
  @ApiResponse({ status: 200, type: WalletSummaryDto })
  async getMyAgencyWallet(@CurrentUser() user: AuthPayload): Promise<WalletSummaryDto> {
    const ownerId = await this.resolveAgencyOwnerId(user);
    return this.getWalletUseCase.execute('AGENCY', ownerId);
  }

  @Get('me/agency/transactions')
  @Roles('agency_owner')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get my agency wallet transaction history' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiResponse({ status: 200, type: TransactionsResponseDto })
  async getMyAgencyWalletTransactions(
    @CurrentUser() user: AuthPayload,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<TransactionsResponseDto> {
    const ownerId = await this.resolveAgencyOwnerId(user);
    return this.getTransactionsUseCase.execute('AGENCY', ownerId, {
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Post('me/agency/cashouts')
  @Roles('agency_owner')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request a cashout from my agency wallet' })
  @ApiResponse({ status: 201, type: CashoutResponseDto })
  async requestAgencyCashout(
    @CurrentUser() user: AuthPayload,
    @Body() body: CreateCashoutRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CashoutResponseDto> {
    const ownerId = await this.resolveAgencyOwnerId(user);
    return this.requestCashout('AGENCY', ownerId, body, res);
  }

  @Get('me/relay-points/:relayPointId')
  @Roles('relay_point_representative')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get my relay point wallet summary' })
  @ApiResponse({ status: 200, type: WalletSummaryDto })
  async getMyRelayPointWallet(
    @CurrentUser() user: AuthPayload,
    @Param('relayPointId') relayPointId: string,
  ): Promise<WalletSummaryDto> {
    const owner = await this.resolveRelayPointFinancialOwner(user, relayPointId);
    return this.getWalletUseCase.execute(owner.ownerType, owner.ownerId);
  }

  @Get('me/relay-points/:relayPointId/transactions')
  @Roles('relay_point_representative')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get my relay point wallet transaction history' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiResponse({ status: 200, type: TransactionsResponseDto })
  async getMyRelayPointWalletTransactions(
    @CurrentUser() user: AuthPayload,
    @Param('relayPointId') relayPointId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<TransactionsResponseDto> {
    const owner = await this.resolveRelayPointFinancialOwner(user, relayPointId);
    return this.getTransactionsUseCase.execute(owner.ownerType, owner.ownerId, {
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Post('me/relay-points/:relayPointId/cashouts')
  @Roles('relay_point_representative')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request a cashout from my relay point wallet' })
  @ApiResponse({ status: 201, type: CashoutResponseDto })
  async requestRelayPointCashout(
    @CurrentUser() user: AuthPayload,
    @Param('relayPointId') relayPointId: string,
    @Body() body: CreateCashoutRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CashoutResponseDto> {
    const owner = await this.resolveRelayPointFinancialOwner(user, relayPointId);
    if (owner.ownerType === 'AGENCY') {
      throw new ForbiddenException(
        'Relay point revenues attached to an agency can only be cashed out from the agency wallet',
      );
    }
    return this.requestCashout(owner.ownerType, owner.ownerId, body, res);
  }

  @Get('me/transporters/:transporterId')
  @Roles('transporter')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get my transporter wallet summary' })
  @ApiResponse({ status: 200, type: WalletSummaryDto })
  async getMyTransporterWallet(
    @CurrentUser() user: AuthPayload,
    @Param('transporterId') transporterId: string,
  ): Promise<WalletSummaryDto> {
    const owner = await this.resolveTransporterFinancialOwner(user, transporterId);
    return this.getWalletUseCase.execute(owner.ownerType, owner.ownerId);
  }

  @Get('me/transporters/:transporterId/transactions')
  @Roles('transporter')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get my transporter wallet transaction history' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'offset', required: false, type: Number, example: 0 })
  @ApiResponse({ status: 200, type: TransactionsResponseDto })
  async getMyTransporterWalletTransactions(
    @CurrentUser() user: AuthPayload,
    @Param('transporterId') transporterId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<TransactionsResponseDto> {
    const owner = await this.resolveTransporterFinancialOwner(user, transporterId);
    return this.getTransactionsUseCase.execute(owner.ownerType, owner.ownerId, {
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Post('me/transporters/:transporterId/cashouts')
  @Roles('transporter')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Request a cashout from my transporter wallet' })
  @ApiResponse({ status: 201, type: CashoutResponseDto })
  async requestTransporterCashout(
    @CurrentUser() user: AuthPayload,
    @Param('transporterId') transporterId: string,
    @Body() body: CreateCashoutRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CashoutResponseDto> {
    const owner = await this.resolveTransporterFinancialOwner(user, transporterId);
    if (owner.ownerType === 'AGENCY') {
      throw new ForbiddenException(
        'Transporter revenues attached to an agency can only be cashed out from the agency wallet',
      );
    }
    return this.requestCashout(owner.ownerType, owner.ownerId, body, res);
  }

  private async requestCashout(
    ownerType: OwnerType,
    ownerId: string,
    body: CreateCashoutRequestDto,
    res: Response,
  ): Promise<CashoutResponseDto> {
    try {
      return await this.requestCashoutUseCase.execute({
        ownerType,
        ownerId,
        amount: body.amount,
        phoneNumber: body.phoneNumber,
        cashoutMethod: body.cashoutMethod,
        description: body.description,
      });
    } catch (error) {
      if (error instanceof Error && 'getResponse' in error) {
        const transportError = this.extractTransportError(
          (error as Error & { getResponse: () => unknown }).getResponse(),
        );
        if (transportError) {
          this.applyTransportHeaders(res, transportError.error);
        }
      }

      throw error;
    }
  }

  private extractTransportError(
    response: unknown,
  ): { error: TransportedHttpSnapshot; trace: TransportedHttpSnapshot[] } | null {
    if (!response || typeof response !== 'object') {
      return null;
    }

    if (!('error' in response) || !('trace' in response)) {
      return null;
    }

    const candidate = response as {
      error?: TransportedHttpSnapshot;
      trace?: TransportedHttpSnapshot[];
    };

    if (!candidate.error || !Array.isArray(candidate.trace)) {
      return null;
    }

    return {
      error: candidate.error,
      trace: candidate.trace,
    };
  }

  private applyTransportHeaders(
    res: Response,
    snapshot: { statusCode: number; correlationId?: string; node: { component: string; role: string } },
  ): void {
    if (snapshot.correlationId) {
      res.setHeader('x-correlation-id', snapshot.correlationId);
    }
    res.setHeader('x-response-origin-service', snapshot.node.component);
    res.setHeader('x-response-origin-layer', snapshot.node.role);
    res.setHeader('x-response-origin-status', String(snapshot.statusCode));
  }

  private async resolveAgencyOwnerId(user: AuthPayload): Promise<string> {
    const agencyId = await this.actorOwnerResolutionService.resolveAgencyIdByOwnerId(String(user.id));
    if (!agencyId) {
      throw new NotFoundException('No agency found for the current user');
    }
    return agencyId;
  }

  private async resolveRelayPointFinancialOwner(
    user: AuthPayload,
    relayPointId: string,
  ): Promise<{ ownerType: OwnerType; ownerId: string }> {
    if (!relayPointId) {
      throw new BadRequestException('relayPointId is required');
    }

    const relayPointIds = await this.actorOwnerResolutionService.resolveRelayPointIdsByRepresentantId(
      String(user.id),
    );
    if (!relayPointIds.includes(relayPointId)) {
      throw new ForbiddenException('Relay point does not belong to current user');
    }

    const agencyId = await this.actorOwnerResolutionService.resolveAgencyIdByRelayPointId(relayPointId);
    if (agencyId) {
      return {
        ownerType: 'AGENCY',
        ownerId: agencyId,
      };
    }

    return {
      ownerType: 'RELAY_POINT',
      ownerId: relayPointId,
    };
  }

  private async resolveTransporterFinancialOwner(
    user: AuthPayload,
    transporterId: string,
  ): Promise<{ ownerType: OwnerType; ownerId: string }> {
    if (!transporterId) {
      throw new BadRequestException('transporterId is required');
    }

    const transporterIds =
      await this.actorOwnerResolutionService.resolveTransporterIdsByRepresentantId(String(user.id));
    if (!transporterIds.includes(transporterId)) {
      throw new ForbiddenException('Transporter does not belong to current user');
    }

    const agencyId = await this.actorOwnerResolutionService.resolveAgencyIdByTransporterId(
      transporterId,
    );
    if (agencyId) {
      return {
        ownerType: 'AGENCY',
        ownerId: agencyId,
      };
    }

    return {
      ownerType: 'TRANSPORTER',
      ownerId: transporterId,
    };
  }
}
