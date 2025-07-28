import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';

@ApiTags('System')
@Controller()
export class AppController {

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Service info',
    description: 'Get basic information about the escrow sales service (public endpoint)'
  })
  @ApiResponse({
    status: 200,
    description: 'Service information',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        service: { type: 'string', example: 'escrow-sales-service' },
        timestamp: { type: 'string', example: '2025-07-28T10:00:00.000Z' }
      }
    }
  })
  getServiceInfo(): { status: string; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: 'escrow-sales-service',
      timestamp: new Date().toISOString()
    };
  }

  @Get('health')
  @Public()
  @ApiOperation({
    summary: 'Health check',
    description: 'Check if the escrow sales service is running and healthy (public endpoint for monitoring)'
  })
  @ApiResponse({
    status: 200,
    description: 'Service is healthy',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        service: { type: 'string', example: 'escrow-sales-service' },
        timestamp: { type: 'string', example: '2025-07-28T10:00:00.000Z' }
      }
    }
  })
  getHealthCheck(): { status: string; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: 'escrow-sales-service',
      timestamp: new Date().toISOString()
    };
  }
}
