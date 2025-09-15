import { Controller, Post, Get, Body, Headers, HttpCode, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { WebhookCaptureService } from '../application/services/webhook-capture.service';
import { WebhookRepositoryService } from '../repositories/webhook.repository';

@ApiTags('Webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly webhookCaptureService: WebhookCaptureService,
    private readonly webhookRepository: WebhookRepositoryService,
    private readonly logger: LoggerService,
  ) {}



  @Get(':id')
  @ApiOperation({ summary: 'Get webhook by ID' })
  @ApiParam({ name: 'id', description: 'Webhook ID' })
  @ApiResponse({ status: 200, description: 'Webhook found' })
  @ApiResponse({ status: 404, description: 'Webhook not found' })
  async getWebhook(@Param('id') id: string) {
    const webhook = await this.webhookRepository.findById(id);
    if (!webhook) {
      return { error: 'Webhook not found' };
    }
    return webhook;
  }

  // REMOVED: getUnprocessedWebhooks() - not applicable to secure webhook processing

  @Public()
  @Post('orange/payment/:reference')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process Orange Money payment status webhooks (secured)' })
  @ApiResponse({ status: 200, description: 'Payment status processed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid security token' })
  @ApiParam({ name: 'reference', description: 'Payment reference' })
  async processOrangePaymentWebhook(
    @Param('reference') reference: string,
    @Query('token') securityToken: string,
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    return await this.webhookCaptureService.processPaymentWebhook({
      reference,
      securityToken,
      paymentMethod: 'orange_money',
      payload,
      headers
    });
  }

  @Public()
  @Post('ynote/mtn/payment/:reference')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process MTN MoMo payment status webhooks via Y-Note (secured)' })
  @ApiResponse({ status: 200, description: 'Payment status processed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid security token' })
  @ApiParam({ name: 'reference', description: 'Payment reference' })
  async processMtnPaymentWebhook(
    @Param('reference') reference: string,
    @Query('token') securityToken: string,
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    return await this.webhookCaptureService.processPaymentWebhook({
      reference,
      securityToken,
      paymentMethod: 'mtn_momo',
      payload,
      headers
    });
  }
}