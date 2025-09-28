import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { WebhookRepositoryService } from '../../repositories/webhook.repository';
import { PaymentRepository } from '../../repositories/payment.repository';
import { createHmac } from 'crypto';
import * as crypto from 'crypto';

// REMOVED: WebhookCaptureRequest - old capture logic not used anymore

export interface ProcessPaymentWebhookRequest {
  reference: string;
  securityToken: string;
  paymentMethod: 'orange_money' | 'mtn_momo';
  payload: any;
  headers: Record<string, string>;
}

@Injectable()
export class WebhookCaptureService {
  constructor(
    private readonly webhookRepository: WebhookRepositoryService,
    private readonly paymentRepository: PaymentRepository,
    private readonly configService: ConfigService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService
  ) {}

  // REMOVED: captureWebhook() - old capture logic replaced by processPaymentWebhook()
  // REMOVED: validateSignature() - not applicable to our security model
  // REMOVED: getUnprocessedWebhooks() - not needed for secure webhook processing
  // REMOVED: markWebhookAsProcessed() - webhooks processed immediately

  async processPaymentWebhook(request: ProcessPaymentWebhookRequest) {
    const correlationId = crypto.randomUUID();

    this.logger.info('Processing payment status webhook', {
      correlationId,
      reference: request.reference,
      paymentMethod: request.paymentMethod,
      hasToken: !!request.securityToken
    });

    // 0. Stocker webhook AVANT traitement pour debug (gestion idempotence)
    let webhook;
    try {
      webhook = await this.webhookRepository.create({
        provider: request.paymentMethod === 'orange_money' ? 'orange_payment' : 'mtn_payment',
        eventType: 'payment_update',
        paymentReference: request.reference, // Reference du payment
        rawPayload: JSON.stringify(request.payload),
        signature: request.securityToken, // Clé cryptée pour validation
        isValid: false, // Pas encore validé
        processed: false,
        processedAt: null
      });
    } catch (error) {
      // Si webhook existe déjà (idempotence), retourner le statut déjà traité
      if (error.code === '23505') { // Contrainte d'unicité violée
        this.logger.info('Webhook already processed - idempotency detected', {
          correlationId,
          reference: request.reference,
          paymentMethod: request.paymentMethod
        });
        return { status: 'already_processed', reference: request.reference };
      }
      throw error;
    }

    try {
      // 1. Validation sécurité multi-couches
      const payment = await this.validateWebhookSecurity(
        request.reference,
        request.securityToken,
        request.paymentMethod,
        request.payload
      );

      // 2. Détection idempotence
      if (payment.status !== 'pending' && payment.status !== 'processing') {
        this.logger.info('Payment already processed - idempotency detected', {
          correlationId,
          reference: request.reference,
          currentStatus: payment.status
        });
        return { status: 'already_processed', reference: request.reference };
      }

      // 3. Mapping statut provider vers statut interne
      const newStatus = this.mapProviderStatus(request.paymentMethod, request.payload);

      // 4. Mise à jour payment en base
      await this.paymentRepository.updateStatus(payment.id, newStatus as any);

      // 5. Mettre à jour webhook avec succès
      const successResult = {
        status: 'processed',
        reference: request.reference,
        paymentId: payment.id,
        newStatus,
        correlationId
      };

      await this.webhookRepository.update(webhook.id, {
        isValid: true,
        processed: true,
        processedAt: new Date(),
        processingResult: JSON.stringify(successResult)
      });

      // 6. Émission événement Kafka (payments-service events)
      await this.emitPaymentEvent(payment, newStatus, request.payload, correlationId);

      this.logger.info('Payment status processed successfully', {
        correlationId,
        paymentId: payment.id,
        oldStatus: payment.status,
        newStatus
      });

      return {
        status: 'processed',
        reference: request.reference,
        paymentId: payment.id,
        newStatus,
        correlationId
      };

    } catch (error) {
      // Marquer webhook comme échec pour debug
      try {
        const errorResult = {
          status: 'failed',
          reference: request.reference,
          error: error.message,
          correlationId
        };

        await this.webhookRepository.update(webhook.id, {
          isValid: false,
          processed: false,
          processedAt: new Date(),
          processingResult: JSON.stringify(errorResult)
        });
      } catch (updateError) {
        this.logger.error('Failed to update webhook status on error', updateError as Error, {
          webhookId: webhook.id,
          correlationId
        });
      }

      this.logger.error('Payment status processing failed', error as Error, {
        correlationId,
        reference: request.reference,
        webhookId: webhook.id
      });
      throw error;
    }
  }

  private async validateWebhookSecurity(
    reference: string,
    securityToken: string,
    paymentMethod: 'orange_money' | 'mtn_momo',
    payload: any
  ) {
    // Couche 1: Validation token sécurité requis
    if (!securityToken) {
      throw new UnauthorizedException('Security token is required');
    }

    // Couche 2: Récupérer payment par reference
    const payment = await this.paymentRepository.findByReference(reference);
    if (!payment) {
      throw new UnauthorizedException('Payment not found for reference');
    }

    // Couche 3: Valider token crypté
    const webhookSecret = this.configService.get<string>('WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new Error('WEBHOOK_SECRET not configured');
    }

    const expectedTokenData = `${payment.createdAt.toISOString()}:${payment.reference}:${payment.paymentMethod}`;
    const expectedToken = crypto
      .createHmac('sha256', webhookSecret)
      .update(expectedTokenData)
      .digest('hex');

    if (securityToken !== expectedToken) {
      this.logger.error('Security token validation failed', new Error('Invalid security token'), {
        reference,
        paymentMethod: payment.paymentMethod,
        receivedTokenLength: securityToken.length,
        expectedTokenLength: expectedToken.length
      });
      throw new UnauthorizedException('Invalid security token');
    }

    // Couche 4: Validation external_payment_id
    const externalPaymentId = this.extractExternalPaymentId(paymentMethod, payload);
    if (payment.externalPaymentId && payment.externalPaymentId !== externalPaymentId) {
      throw new UnauthorizedException('External payment ID mismatch');
    }

    return payment;
  }

  private extractExternalPaymentId(paymentMethod: 'orange_money' | 'mtn_momo', payload: any): string {
    if (paymentMethod === 'orange_money') {
      return payload.txnid; // txnId est stocké comme externalPaymentId
    } else {
      return payload.MessageId; // MessageId stocké comme externalPaymentId
    }
  }


  private mapProviderStatus(paymentMethod: 'orange_money' | 'mtn_momo', payload: any): string {
    if (paymentMethod === 'orange_money') {
      switch (payload.status?.toUpperCase()) {
        case 'SUCCESSFULL':
        case 'SUCCESS':
          return 'completed';
        case 'CANCELLED':
        case 'FAILED':
        case 'EXPIRED':
          return 'failed';
        case 'PENDING':
          return 'processing';
        default:
          return 'processing';
      }
    } else {
      // MTN MoMo via Y-Note
      if (payload.ErrorCode === 200 && payload.Status === 'SUCCESSFUL') {
        return 'completed';
      } else if (payload.ErrorCode !== 200) {
        return 'failed';
      } else {
        return 'processing';
      }
    }
  }

  private async emitPaymentEvent(payment: any, newStatus: string, webhookPayload: any, correlationId: string) {
    try {
      if (newStatus === 'completed') {
        // Payload spécifique payments-service pour payment.completed
        const eventPayload = {
          paymentId: payment.id,
          reference: payment.reference,
          orderId: payment.orderId,
          userId: payment.userId,
          amount: payment.amount,
          currency: 'XAF',
          paymentMethod: payment.paymentMethod,
          phoneNumber: payment.phoneNumber,
          externalPaymentId: payment.externalPaymentId,
          externalTransactionId: payment.externalTransactionId,
          completedAt: new Date().toISOString(),
          providerResponse: {
            status: webhookPayload.status,
            message: webhookPayload.message
          }
        };

        // Événement spécifique payments-service avec préfixe
        await this.kafkaProducer.emit('payments.payment.completed' as any, eventPayload, correlationId);
        this.logger.info('payments.payment.completed event published', { paymentId: payment.id, correlationId });

      } else if (newStatus === 'failed') {
        // Payload spécifique payments-service pour payment.failed
        const eventPayload = {
          paymentId: payment.id,
          reference: payment.reference,
          orderId: payment.orderId,
          userId: payment.userId,
          amount: payment.amount,
          currency: 'XAF',
          paymentMethod: payment.paymentMethod,
          phoneNumber: payment.phoneNumber,
          externalPaymentId: payment.externalPaymentId,
          failedAt: new Date().toISOString(),
          failureReason: webhookPayload.message || 'Payment failed',
          providerResponse: {
            status: webhookPayload.status,
            errorCode: webhookPayload.ErrorCode
          }
        };

        // Événement spécifique payments-service avec préfixe
        await this.kafkaProducer.emit('payments.payment.failed' as any, eventPayload, correlationId);
        this.logger.info('payments.payment.failed event published', { paymentId: payment.id, correlationId });
      }
    } catch (kafkaError) {
      this.logger.error('Failed to publish payment event', kafkaError as Error, {
        paymentId: payment.id,
        newStatus,
        correlationId
      });
      // Continue - don't fail webhook for Kafka errors
    }
  }

  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }
}