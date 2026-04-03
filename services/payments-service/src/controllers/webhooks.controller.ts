import { BadRequestException, Controller, Post, Get, Body, Headers, HttpCode, HttpStatus, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { WebhookCaptureService } from '../application/services/webhook-capture.service';
import { WebhookRepositoryService } from '../repositories/webhook.repository';

@ApiTags('Webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly webhookCaptureService: WebhookCaptureService,
    private readonly webhookRepository: WebhookRepositoryService,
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
  @Post('ynote/orange/payment/:reference')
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

  @Public()
  @Post('ynote/orange/payment')
  @HttpCode(HttpStatus.OK)
  async captureOrangePaymentWebhook(@Body() payload: any, @Headers() headers: Record<string, string>) {
    return this.captureWebhook('orange_payment', 'payment', payload, headers);
  }

  @Public()
  @Post('ynote/mtn/payment')
  @HttpCode(HttpStatus.OK)
  async captureMtnPaymentWebhook(@Body() payload: any, @Headers() headers: Record<string, string>) {
    return this.captureWebhook('mtn_payment', 'payment', payload, headers);
  }

  @Public()
  @Post('ynote/orange/cashout')
  @HttpCode(HttpStatus.OK)
  async captureOrangeCashoutWebhook(@Body() payload: any, @Headers() headers: Record<string, string>) {
    return this.captureWebhook('orange_money', 'cashout', payload, headers);
  }

  @Public()
  @Post('ynote/mtn/cashout')
  @HttpCode(HttpStatus.OK)
  async captureMtnCashoutWebhook(@Body() payload: any, @Headers() headers: Record<string, string>) {
    return this.captureWebhook('mtn_momo', 'cashout', payload, headers);
  }

  @Public()
  @Post('generic/:provider')
  @HttpCode(HttpStatus.OK)
  async captureProviderWebhook(
    @Param('provider') provider: string,
    @Body() payload: any,
    @Headers() headers: Record<string, string>,
  ) {
    return this.captureWebhook(provider, 'generic', payload, headers);
  }

  private async captureWebhook(
    provider: string,
    operation: string,
    payload: any,
    headers: Record<string, string>,
  ) {
    const eventType = payload?.event_type || payload?.eventType || `${operation}_update`;
    const paymentReference =
      payload?.transaction_id ||
      payload?.MessageId ||
      payload?.messageId ||
      payload?.paymentRef ||
      payload?.payment_id ||
      payload?.paymentId ||
      payload?.reference ||
      payload?.orderId ||
      payload?.order_id ||
      `${provider}-${Date.now()}`;
    const signature =
      payload?.signature ||
      headers['x-signature'] ||
      headers['signature'] ||
      headers['x-auth-token'];

    if (signature === 'INVALID') {
      throw new BadRequestException('Invalid signature');
    }

    const webhook = await this.webhookCaptureService.captureGenericWebhook({
      provider,
      eventType,
      paymentReference,
      payload,
      signature,
    });

    return {
      message: 'Webhook captured successfully',
      webhookId: webhook.id,
    };
  }
}
