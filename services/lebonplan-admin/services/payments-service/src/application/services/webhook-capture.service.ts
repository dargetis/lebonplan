import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WebhookRepositoryService } from '../../repositories/webhook.repository';
import { createHmac } from 'crypto';

export interface WebhookCaptureRequest {
  provider: string;
  eventType: string;
  paymentId?: string;
  payload: any;
  signature?: string;
  headers?: Record<string, string>;
}

@Injectable()
export class WebhookCaptureService {
  private readonly logger = new Logger(WebhookCaptureService.name);

  constructor(
    private readonly webhookRepository: WebhookRepositoryService,
    private readonly configService: ConfigService,
  ) {}

  async captureWebhook(request: WebhookCaptureRequest) {
    this.logger.log(`Capturing webhook from provider: ${request.provider}, event: ${request.eventType}`);

    try {
      // Validate signature if provided
      const isValid = request.signature 
        ? this.validateSignature(request.provider, JSON.stringify(request.payload), request.signature)
        : false;

      // Store webhook in database
      const webhook = await this.webhookRepository.create({
        provider: request.provider,
        eventType: request.eventType,
        paymentId: request.paymentId || null,
        rawPayload: JSON.stringify(request.payload),
        signature: request.signature || null,
        isValid,
        processed: false,
      });

      this.logger.log(`Webhook captured with ID: ${webhook.id}`);
      
      return {
        webhookId: webhook.id,
        isValid,
        message: 'Webhook captured successfully'
      };

    } catch (error) {
      this.logger.error(`Failed to capture webhook: ${error.message}`, error.stack);
      throw error;
    }
  }

  private validateSignature(provider: string, payload: string, signature: string): boolean {
    try {
      let secret: string;
      
      switch (provider.toLowerCase()) {
        case 'ynote-mtn':
          secret = this.configService.get<string>('YNOTE_MTN_CUSTOMER_SECRET') || '';
          break;
        case 'ynote-orange-cashout':
          secret = this.configService.get<string>('YNOTE_ORANGE_CASHOUT_CUSTOMER_SECRET') || '';
          break;
        case 'ynote-orange-local':
          secret = this.configService.get<string>('YNOTE_ORANGE_LOCAL_PASSWORD') || '';
          break;
        default:
          this.logger.warn(`Unknown provider for signature validation: ${provider}`);
          return false;
      }

      if (!secret) {
        this.logger.warn(`No secret configured for provider: ${provider}`);
        return false;
      }

      // Generate HMAC signature
      const expectedSignature = createHmac('sha256', secret)
        .update(payload)
        .digest('hex');

      const isValid = signature === expectedSignature || signature === `sha256=${expectedSignature}`;
      
      if (!isValid) {
        this.logger.warn(`Signature validation failed for provider: ${provider}`);
      }

      return isValid;
    } catch (error) {
      this.logger.error(`Error validating signature: ${error.message}`);
      return false;
    }
  }

  async getUnprocessedWebhooks() {
    return await this.webhookRepository.findUnprocessed();
  }

  async markWebhookAsProcessed(webhookId: string, processingError?: string) {
    return await this.webhookRepository.markAsProcessed(webhookId, processingError);
  }
}