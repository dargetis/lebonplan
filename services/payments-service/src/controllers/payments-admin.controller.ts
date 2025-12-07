import { Controller, Get, Query, HttpCode, HttpStatus, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { GetPaymentsUseCase, GetPaymentsQuery, GetPaymentsResponse } from '../application/use-cases/get-payments.use-case';
import { ForbiddenException } from '@nestjs/common';

@Controller('admin/payments')
@ApiTags('Payments Administration')
@ApiBearerAuth('access-token')
export class PaymentsAdminController {
  constructor(
    private readonly getPaymentsUseCase: GetPaymentsUseCase,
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

    // Check if user is admin
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin') || user.roles?.includes('admin');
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
}
