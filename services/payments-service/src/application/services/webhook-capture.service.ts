import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { WebhookRepositoryService } from '../../repositories/webhook.repository';
import { PaymentRepository } from '../../repositories/payment.repository';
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
  constructor(
    private readonly webhookRepository: WebhookRepositoryService,
    private readonly paymentRepository: PaymentRepository,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService
  ) {}

  async captureWebhook(request: WebhookCaptureRequest) {
    this.logger.info(`Capturing webhook from provider: ${request.provider}, event: ${request.eventType}`, {
      provider: request.provider,
      eventType: request.eventType,
      paymentId: request.paymentId
    });

    try {
      // Validate signature if provided
      const isValid = request.signature 
        ? this.validateSignature(request.provider, JSON.stringify(request.payload), request.signature)
        : false;

      // Validate paymentId as UUID and check if payment exists
      let validPaymentId: string | null = null;
      
      if (request.paymentId && this.isValidUUID(request.paymentId)) {
        const existingPayment = await this.paymentRepository.findById(request.paymentId);
        if (existingPayment) {
          validPaymentId = request.paymentId;
        } else {
          this.logger.warn('PaymentId not found in database, storing as null', {
            paymentId: request.paymentId,
            provider: request.provider
          });
        }
      } else if (request.paymentId) {
        this.logger.warn('Invalid UUID format for paymentId, storing as null', {
          paymentId: request.paymentId,
          provider: request.provider
        });
      }

      // Store webhook in database
      const webhook = await this.webhookRepository.create({
        provider: request.provider,
        eventType: request.eventType,
        paymentId: validPaymentId,
        rawPayload: JSON.stringify(request.payload),
        signature: request.signature || null,
        isValid,
        processed: false,
      });

      this.logger.info(`Webhook captured with ID: ${webhook.id}`, {
        webhookId: webhook.id,
        provider: request.provider,
        eventType: request.eventType
      });
      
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
        case 'mtn_payment':
        case 'mtn_cashout':
          secret = this.configService.get<string>('YNOTE_MTN_CUSTOMER_SECRET') || '';
          break;
        case 'orange_payment':
        case 'orange_cashout':
          secret = this.configService.get<string>('YNOTE_ORANGE_CUSTOMER_SECRET') || '';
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

  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }
}