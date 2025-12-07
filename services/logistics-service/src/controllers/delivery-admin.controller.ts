import {
  Controller,
  Get,
  Query,
  ForbiddenException,
  Req
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth
} from '@nestjs/swagger';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';
import { DeliveryService } from '../services/delivery.service';
import { LoggerService } from '@lebonplan/shared-logging';

@ApiTags('Deliveries Administration')
@ApiBearerAuth('access-token')
@Controller('admin/deliveries')
export class DeliveryAdminController {
  constructor(
    private readonly deliveryService: DeliveryService,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @ApiOperation({
    summary: 'Get all deliveries (admin only)',
    description: 'Retrieves all deliveries with pagination. Admin access only.'
  })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of deliveries to return' })
  @ApiQuery({ name: 'offset', required: false, type: Number, description: 'Number of deliveries to skip' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'],
    description: 'Filter by delivery status'
  })
  @ApiResponse({
    status: 200,
    description: 'Deliveries retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        deliveries: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              packageId: { type: 'string' },
              status: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
              startedAt: { type: 'string', format: 'date-time' },
              estimatedEnd: { type: 'string', format: 'date-time' },
              completedAt: { type: 'string', format: 'date-time' },
              updatedAt: { type: 'string', format: 'date-time' }
            }
          }
        },
        pagination: {
          type: 'object',
          properties: {
            total: { type: 'number' },
            limit: { type: 'number' },
            offset: { type: 'number' },
            hasMore: { type: 'boolean' }
          }
        }
      }
    }
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Admin access required'
  })
  async getAllDeliveries(
    @CurrentUser() user: AuthPayload,
    @Req() req: any,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('status') status?: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
  ) {
    const logger = req.logger || this.logger;
    const userId = String(user.id);

    // Check if user is admin
    const isAdmin = user.roles?.some((role: any) => role.roleName === 'admin') || user.roles?.includes('admin');
    if (!isAdmin) {
      throw new ForbiddenException('Admin access required to list all deliveries');
    }

    logger.info('Getting all deliveries (admin)', { userId, limit, offset, status });

    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    const parsedOffset = offset ? parseInt(offset, 10) : 0;

    const deliveries = await this.deliveryService.getAllDeliveries(parsedLimit, parsedOffset, status);
    const total = await this.deliveryService.countDeliveries(status);
    const hasMore = parsedOffset + parsedLimit < total;

    return {
      deliveries,
      pagination: {
        total,
        limit: parsedLimit,
        offset: parsedOffset,
        hasMore
      }
    };
  }
}
