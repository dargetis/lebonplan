import { Controller, Get, Redirect, HttpStatus, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiExcludeEndpoint } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { Response } from 'express';
import { AppService } from './app.service';

@Controller()
@ApiTags('Health')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Public()
  @ApiExcludeEndpoint()
  @Redirect('/health', 302)
  getHome() {
    return;
  }

  @Get('health')
  @Public()
  @ApiOperation({ summary: 'Check service health, database connectivity and payment providers status' })
  @ApiResponse({ 
    status: 200, 
    description: 'Service is healthy with at least one provider enabled',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'healthy' },
        service: { type: 'string', example: 'payments-service' },
        uptime: { type: 'number', example: 12345 },
        database: { type: 'string', example: 'connected' },
        providers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', example: 'orange_payment' },
              enabled: { type: 'boolean', example: true },
              lastChecked: { type: 'string', example: '2024-01-01T00:00:00.000Z' }
            }
          }
        },
        providersStatus: { type: 'string', example: 'healthy' },
        providersMessage: { type: 'string', example: 'Service is healthy with 2/4 providers enabled' },
        timestamp: { type: 'string', example: '2024-01-01T00:00:00.000Z' },
        responseTime: { type: 'string', example: '1.23ms' },
        docs: { type: 'string', example: '/docs' }
      }
    }
  })
  @ApiResponse({ status: 503, description: 'Service unavailable (no providers enabled or database error)' })
  async getHealth(@Res() res: Response) {
    const health = await this.appService.getHealth();
    
    const statusCode = health.status === 'healthy' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
    
    return res.status(statusCode).json(health);
  }
}
