import { Controller, Get, Query, HttpCode, HttpStatus, Req, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { CurrentUser, AuthPayload, AuthGuard } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { GetPaymentsUseCase, GetPaymentsQuery, GetPaymentsResponse } from '../application/use-cases/get-payments.use-case';
import { UpdatePaymentStatusUseCase, UpdatePaymentStatusCommand, UpdatePaymentStatusResponse } from '../application/use-cases/update-payment-status.use-case';
import { ForbiddenException } from '@nestjs/common';

export enum PaymentStatusEnum {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export class UpdatePaymentStatusDto {
  @IsEnum(PaymentStatusEnum)
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

  @IsOptional()
  @IsString()
  comment?: string;

  @IsOptional()
  @IsString()
  externalPaymentId?: string;
}

@Controller('admin/payments')
@ApiTags('Payments Administration')
@ApiBearerAuth('access-token')
@UseGuards(AuthGuard)
export class PaymentsAdminController {
  constructor(
    private readonly getPaymentsUseCase: GetPaymentsUseCase,
    private readonly updatePaymentStatusUseCase: UpdatePaymentStatusUseCase,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all payments (admin only)',
    description: 'Retrieves all payments with pagination. Admin access only.'
  })
  @ApiResponse({ status: 200, description: 'Payments retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of payments to return' })
  @ApiQuery({ name: 'offset', required: false, type: Number, description: 'Number of payments to skip' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'], description: 'Filter by payment status' })
  async getPayments(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('status') status?: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
  ): Promise<GetPaymentsResponse> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    // roles sont des strings minuscules issus du JWT Veridot (ex: 'admin', 'user')
    const isAdmin = Array.isArray(user.roles) && user.roles.includes('admin');
    if (!isAdmin) {
      throw new ForbiddenException('Admin access required to list all payments');
    }

    logger.info('Getting all payments (admin)', { userId, limit, offset, status });

    const query: GetPaymentsQuery = {
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
      status
    };

    return await this.getPaymentsUseCase.execute(query);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update payment status (admin only)',
    description: 'Updates the status of a payment. Admin access only. Can optionally add a comment to the description field.'
  })
  @ApiParam({ name: 'id', description: 'Payment ID' })
  @ApiBody({ type: UpdatePaymentStatusDto })
  @ApiResponse({ status: 200, description: 'Payment status updated successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin access required' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async updatePaymentStatus(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Param('id') paymentId: string,
    @Body() dto: UpdatePaymentStatusDto
  ): Promise<UpdatePaymentStatusResponse> {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    // roles sont des strings minuscules issus du JWT Veridot (ex: 'admin', 'user')
    const isAdmin = Array.isArray(user.roles) && user.roles.includes('admin');
    if (!isAdmin) {
      throw new ForbiddenException('Admin access required to update payment status');
    }

    logger.info('Updating payment status (admin)', { userId, paymentId, newStatus: dto.status });

    const command: UpdatePaymentStatusCommand = {
      paymentId,
      status: dto.status,
      comment: dto.comment,
      externalPaymentId: dto.externalPaymentId,
    };

    return await this.updatePaymentStatusUseCase.execute(command, logger);
  }
}
