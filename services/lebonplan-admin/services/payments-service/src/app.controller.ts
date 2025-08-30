import { Controller, Get, Redirect } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiExcludeEndpoint } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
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
  @ApiOperation({ summary: 'Check service health and database connectivity' })
  @ApiResponse({ 
    status: 200, 
    description: 'Service is healthy',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        service: { type: 'string', example: 'payments-service' },
        uptime: { type: 'number', example: 12345 },
        database: { type: 'string', example: 'connected' },
        timestamp: { type: 'string', example: '2024-01-01T00:00:00.000Z' },
        responseTime: { type: 'string', example: '1.23ms' },
        docs: { type: 'string', example: '/docs' }
      }
    }
  })
  @ApiResponse({ status: 503, description: 'Service unavailable' })
  async getHealth() {
    return this.appService.getHealth();
  }
}
