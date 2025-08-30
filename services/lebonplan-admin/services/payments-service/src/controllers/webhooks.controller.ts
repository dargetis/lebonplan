import { Controller, Post, Get, Body, Headers, Logger, HttpCode, HttpStatus, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam } from '@nestjs/swagger';
import { WebhookCaptureService } from '../application/services/webhook-capture.service';
import { WebhookRepositoryService } from '../repositories/webhook.repository';

@ApiTags('Webhooks')
@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    private readonly webhookCaptureService: WebhookCaptureService,
    private readonly webhookRepository: WebhookRepositoryService,
  ) {}

  @Post('ynote/mtn')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture Y-Note MTN Mobile Money webhooks' })
  @ApiResponse({ status: 200, description: 'Webhook captured successfully' })
  @ApiBody({ description: 'Y-Note MTN webhook payload' })
  async captureYNoteMtnWebhook(
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.log('Received Y-Note MTN webhook');

    const signature = headers['x-signature'] || headers['signature'];
    
    return await this.webhookCaptureService.captureWebhook({
      provider: 'ynote-mtn',
      eventType: payload.event_type || payload.eventType || 'payment_update',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      payload,
      signature,
      headers,
    });
  }

  @Post('ynote/orange/cashout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture Y-Note Orange Money Cashout webhooks' })
  @ApiResponse({ status: 200, description: 'Webhook captured successfully' })
  @ApiBody({ description: 'Y-Note Orange cashout webhook payload' })
  async captureYNoteOrangeCashoutWebhook(
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.log('Received Y-Note Orange Cashout webhook');

    const signature = headers['x-signature'] || headers['signature'];
    
    return await this.webhookCaptureService.captureWebhook({
      provider: 'ynote-orange-cashout',
      eventType: payload.event_type || payload.eventType || 'cashout_update',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      payload,
      signature,
      headers,
    });
  }

  @Post('ynote/orange/local')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture Y-Note Orange Money Local webhooks' })
  @ApiResponse({ status: 200, description: 'Webhook captured successfully' })
  @ApiBody({ description: 'Y-Note Orange local webhook payload' })
  async captureYNoteOrangeLocalWebhook(
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.log('Received Y-Note Orange Local webhook');

    const signature = headers['x-signature'] || headers['signature'];
    
    return await this.webhookCaptureService.captureWebhook({
      provider: 'ynote-orange-local',
      eventType: payload.event_type || payload.eventType || 'payment_update',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      payload,
      signature,
      headers,
    });
  }

  @Post('generic/:provider')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generic webhook capture endpoint' })
  @ApiResponse({ status: 200, description: 'Webhook captured successfully' })
  @ApiBody({ description: 'Generic webhook payload' })
  async captureGenericWebhook(
    @Param('provider') provider: string,
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.log(`Received webhook from provider: ${provider}`);

    const signature = headers['x-signature'] || headers['signature'];
    
    return await this.webhookCaptureService.captureWebhook({
      provider,
      eventType: payload.event_type || payload.eventType || 'unknown',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      payload,
      signature,
      headers,
    });
  }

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

  @Get('unprocessed/list')
  @ApiOperation({ summary: 'Get all unprocessed webhooks' })
  @ApiResponse({ status: 200, description: 'List of unprocessed webhooks' })
  async getUnprocessedWebhooks() {
    return await this.webhookCaptureService.getUnprocessedWebhooks();
  }
}