import { Controller, Post, Get, Body, Headers, HttpCode, HttpStatus, Param } from '@nestjs/common';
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


  @Public()
  @Post('ynote/mtn/payment')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture MTN Mobile Money payment webhooks' })
  @ApiResponse({ status: 200, description: 'Webhook captured successfully' })
  @ApiBody({ description: 'MTN Mobile Money payment webhook payload' })
  async captureMtnPaymentWebhook(
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.info('Received MTN Mobile Money payment webhook', {
      provider: 'mtn_payment',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      eventType: payload.event_type || payload.eventType || 'payment_update'
    });

    const signature = headers['x-signature'] || headers['signature'];
    
    return await this.webhookCaptureService.captureWebhook({
      provider: 'mtn_payment',
      eventType: payload.event_type || payload.eventType || 'payment_update',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      payload,
      signature,
      headers,
    });
  }

  @Public()
  @Post('ynote/orange/cashout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture Orange Money cashout webhooks' })
  @ApiResponse({ status: 200, description: 'Webhook captured successfully' })
  @ApiBody({ description: 'Orange Money cashout webhook payload' })
  async captureOrangeCashoutWebhook(
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.info('Received Orange Money cashout webhook', {
      provider: 'orange_cashout',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      eventType: payload.event_type || payload.eventType || 'cashout_update'
    });

    const signature = headers['x-signature'] || headers['signature'];
    
    return await this.webhookCaptureService.captureWebhook({
      provider: 'orange_cashout',
      eventType: payload.event_type || payload.eventType || 'cashout_update',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      payload,
      signature,
      headers,
    });
  }

  @Public()
  @Post('ynote/orange/payment')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture Orange Money payment webhooks' })
  @ApiResponse({ status: 200, description: 'Webhook captured successfully' })
  @ApiBody({ description: 'Orange Money payment webhook payload' })
  async captureOrangePaymentWebhook(
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.info('Received Orange Money payment webhook', {
      provider: 'orange_payment',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      eventType: payload.event_type || payload.eventType || 'payment_update'
    });

    const signature = headers['x-signature'] || headers['signature'];
    
    return await this.webhookCaptureService.captureWebhook({
      provider: 'orange_payment',
      eventType: payload.event_type || payload.eventType || 'payment_update',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      payload,
      signature,
      headers,
    });
  }

  @Public()
  @Post('ynote/mtn/cashout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Capture MTN Mobile Money cashout webhooks' })
  @ApiResponse({ status: 200, description: 'Webhook captured successfully' })
  @ApiBody({ description: 'MTN Mobile Money cashout webhook payload' })
  async captureMtnCashoutWebhook(
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    this.logger.info('Received MTN Mobile Money cashout webhook', {
      provider: 'mtn_cashout',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      eventType: payload.event_type || payload.eventType || 'cashout_update'
    });

    const signature = headers['x-signature'] || headers['signature'];
    
    return await this.webhookCaptureService.captureWebhook({
      provider: 'mtn_cashout',
      eventType: payload.event_type || payload.eventType || 'cashout_update',
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      payload,
      signature,
      headers,
    });
  }

  @Public()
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
    this.logger.info('Received generic webhook', {
      provider,
      paymentId: payload.payment_id || payload.paymentId || payload.transaction_id,
      eventType: payload.event_type || payload.eventType || 'unknown'
    });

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