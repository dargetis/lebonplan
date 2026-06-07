import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { WebhookRepositoryService } from '../../repositories/webhook.repository';
import { PaymentRepository } from '../../repositories/payment.repository';
import { CashoutRepository } from '../../repositories/cashout.repository';
import { WalletEventRepository } from '../../repositories/wallet-event.repository';
import { WalletPaymentService } from './wallet-payment.service';
import * as crypto from 'crypto';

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
    private readonly cashoutRepository: CashoutRepository,
    private readonly walletEventRepository: WalletEventRepository,
    private readonly walletPaymentService: WalletPaymentService,
    private readonly configService: ConfigService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService
  ) { }

  async captureGenericWebhook(input: {
    provider: string;
    eventType: string;
    paymentReference: string;
    payload: any;
    signature?: string;
  }) {
    const existing = await this.webhookRepository.findByPaymentReference(input.paymentReference);
    const duplicated = existing.find(
      (webhook) =>
        webhook.provider === input.provider &&
        webhook.signature === (input.signature ?? null),
    );

    if (duplicated) {
      return duplicated;
    }

    const webhook = await this.webhookRepository.create({
      provider: input.provider,
      eventType: input.eventType,
      paymentReference: input.paymentReference,
      rawPayload: JSON.stringify(input.payload),
      signature: input.signature ?? null,
      isValid: input.signature === 'VALID',
      processed: true,
      processedAt: new Date(),
      processingResult: JSON.stringify({
        status: 'captured',
        provider: input.provider,
        eventType: input.eventType,
      }),
    });

    await this.syncCapturedCashoutWebhook(input);
    return webhook;
  }

  async processPaymentWebhook(request: ProcessPaymentWebhookRequest) {
    const correlationId = crypto.randomUUID();

    this.logger.info('Processing payment status webhook', {
      correlationId,
      reference: request.reference,
      paymentMethod: request.paymentMethod,
      hasToken: !!request.securityToken
    });

    // 0. Idempotence : vérifier si ce webhook exact a déjà été reçu
    const provider = request.paymentMethod === 'orange_money' ? 'orange_payment' : 'mtn_payment';
    const existing = await this.webhookRepository.findBySignatureAndReference(
      request.securityToken,
      request.reference,
      provider
    );
    if (existing) {
      this.logger.info('Webhook already received - idempotency detected', {
        correlationId,
        reference: request.reference,
        webhookId: existing.id,
        alreadyProcessed: existing.processed
      });
      return { status: 'already_processed', reference: request.reference };
    }

    // Stocker le webhook pour traçabilité
    const webhook = await this.webhookRepository.create({
      provider,
      eventType: 'payment_update',
      paymentReference: request.reference,
      rawPayload: JSON.stringify(request.payload),
      signature: request.securityToken,
      isValid: false,
      processed: false,
      processedAt: null
    });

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

      // 4.b. Si le paiement échoue et qu'une part wallet avait été "held", on la libère.
      if (newStatus === 'failed') {
        await this.walletPaymentService
          .releaseFromPayment(payment, 'payment_webhook_failed')
          .catch((releaseError) => {
            this.logger.error('Failed to release wallet hold after webhook failure', releaseError as Error, {
              paymentId: payment.id,
              orderId: payment.orderId,
            });
          });
      }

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

      const failureReason = newStatus === 'failed'
        ? (request.payload?.Reason || request.payload?.ErrorMessage || request.payload?.message || null)
        : null;

      this.logger.info('Payment status processed successfully', {
        correlationId,
        paymentId: payment.id,
        oldStatus: payment.status,
        newStatus,
        ...(failureReason && { failureReason })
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
      // externalPaymentId stocké en DB = txnid (retourné par /mp/pay)
      // Le webhook Orange envoie txnid — fallback payToken si absent
      return payload.txnid || payload.payToken;
    } else {
      return payload.MessageId;
    }
  }


  private mapProviderStatus(paymentMethod: 'orange_money' | 'mtn_momo', payload: any): string {
    if (paymentMethod === 'orange_money') {
      // Orange peut renvoyer le statut final dans `status` ou, en cas de refus
      // utilisateur, dans `confirmtxnstatus`. On considère les deux.
      const rawStatus = (payload.status ?? payload.confirmtxnstatus ?? '').toString().toUpperCase();
      switch (rawStatus) {
        case 'SUCCESSFULL':
        case 'SUCCESS':
        case 'SUCCESSFUL':
        case 'COMPLETED':
          return 'completed';
        case 'CANCELLED':
        case 'CANCELED':
        case 'FAILED':
        case 'FAILURE':
        case 'EXPIRED':
        case 'REJECTED':
        case 'DECLINED':
        case 'ABORTED':
        case 'TIMEOUT':
        case 'TIMED_OUT':
        case 'INSUFFICIENT_FUNDS':
        case 'NOT_ENOUGH_FUNDS':
          return 'failed';
        case 'PENDING':
        case 'INITIATED':
          return 'processing';
        default:
          return 'processing';
      }
    } else {
      // MTN MoMo via Y-Note
      // ErrorCode:200 ne signifie pas succès — MTN peut renvoyer 200 avec Status:FAILED
      // Le Status est autoritatif
      const status = String(payload.Status || '').toUpperCase();
      if (status === 'SUCCESSFUL' || status === 'SUCCESS') {
        return 'completed';
      } else if (status === 'FAILED' || status === 'REJECTED' || status === 'CANCELLED' || status === 'EXPIRED') {
        return 'failed';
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
        // Événement standardisé payments-service
        await this.kafkaProducer.emit(KAFKA_EVENTS['payments-service'].PAYMENT_COMPLETED, {
          paymentId: payment.id,
          orderId: payment.orderId,
          amount: payment.amount,
          currency: 'XAF',
          paymentMethod: payment.paymentMethod,
          transactionId: payment.externalPaymentId,
          provider: payment.paymentMethod,
          paidAt: new Date().toISOString(),
          buyerId: payment.userId,
          metadata: {
            reference: payment.reference,
            phoneNumber: payment.phoneNumber,
            providerResponse: {
              status: webhookPayload.status,
              message: webhookPayload.message
            }
          }
        }, correlationId);
        this.logger.info('payments.payment.completed event published', { paymentId: payment.id, correlationId });

      } else if (newStatus === 'failed') {
        // Événement standardisé payments-service
        await this.kafkaProducer.emit(KAFKA_EVENTS['payments-service'].PAYMENT_FAILED, {
          paymentId: payment.id,
          orderId: payment.orderId,
          amount: payment.amount,
          currency: 'XAF',
          paymentMethod: payment.paymentMethod,
          transactionId: payment.externalPaymentId,
          provider: payment.paymentMethod,
          failedAt: new Date().toISOString(),
          buyerId: payment.userId,
          failureReason: webhookPayload.message || 'Payment failed',
          metadata: {
            reference: payment.reference,
            phoneNumber: payment.phoneNumber,
            providerResponse: {
              status: webhookPayload.status,
              errorCode: webhookPayload.ErrorCode
            }
          }
        }, correlationId);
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

  private async syncCapturedCashoutWebhook(input: {
    provider: string;
    eventType: string;
    paymentReference: string;
    payload: any;
    signature?: string;
  }): Promise<void> {
    if (!this.isCashoutProvider(input.provider)) {
      return;
    }

    const externalCashoutId = this.extractCashoutExternalId(input.payload);
    const reference = this.extractCashoutReference(input.payload, input.paymentReference);

    let cashout =
      (externalCashoutId && (await this.cashoutRepository.findByExternalCashoutId(externalCashoutId))) ||
      (externalCashoutId && (await this.cashoutRepository.findByTransactionId(externalCashoutId))) ||
      null;

    if (!cashout && reference) {
      cashout = await this.cashoutRepository.findByReference(reference);
    }

    if (!cashout) {
      return;
    }

    const nextStatus = this.mapCapturedCashoutStatus(input.payload);
    const failureReason = nextStatus === 'failed' ? this.extractCashoutFailureReason(input.payload) : null;

    if (
      nextStatus === 'failed' &&
      (cashout.status === 'requested' || cashout.status === 'processing')
    ) {
      const walletAggregate = await this.walletEventRepository.getByOwner(
        cashout.ownerType as any,
        cashout.ownerId,
        cashout.currency as 'XAF',
      );
      walletAggregate.reverseCashout({
        reference: cashout.reference,
        amountInCents: cashout.amount,
        feeAmountInCents: cashout.feeAmount,
        reason: 'provider_webhook_failed',
        occurredAt: new Date(),
      });
      walletAggregate.updateTransactionStatus({
        reference: cashout.reference,
        type: 'cashout',
        referenceType: 'cashout',
        referenceId: cashout.reference,
        status: 'failed',
        occurredAt: new Date(),
      });
      if (cashout.feeAmount > 0) {
        walletAggregate.updateTransactionStatus({
          reference: cashout.reference,
          type: 'cashout_fee',
          referenceType: 'cashout',
          referenceId: cashout.reference,
          status: 'failed',
          occurredAt: new Date(),
        });
      }
      await this.walletEventRepository.save(walletAggregate);
    }

    if (
      nextStatus === 'completed' &&
      (cashout.status === 'requested' || cashout.status === 'processing')
    ) {
      const walletAggregate = await this.walletEventRepository.getByOwner(
        cashout.ownerType as any,
        cashout.ownerId,
        cashout.currency as 'XAF',
      );
      walletAggregate.updateTransactionStatus({
        reference: cashout.reference,
        type: 'cashout',
        referenceType: 'cashout',
        referenceId: cashout.reference,
        status: 'completed',
        occurredAt: new Date(),
      });
      if (cashout.feeAmount > 0) {
        walletAggregate.updateTransactionStatus({
          reference: cashout.reference,
          type: 'cashout_fee',
          referenceType: 'cashout',
          referenceId: cashout.reference,
          status: 'completed',
          occurredAt: new Date(),
        });
      }
      await this.walletEventRepository.save(walletAggregate);
    }

    await this.cashoutRepository.update(cashout.id, {
      externalCashoutId: externalCashoutId ?? cashout.externalCashoutId,
      transactionId: externalCashoutId ?? cashout.transactionId,
      status: nextStatus,
      failureReason,
      processedAt:
        nextStatus === 'completed' || nextStatus === 'failed' ? new Date() : cashout.processedAt,
    });
  }

  private isCashoutProvider(provider: string): boolean {
    return (
      provider === 'orange_money' ||
      provider === 'mtn_momo' ||
      provider === 'orange_cashout' ||
      provider === 'mtn_cashout'
    );
  }

  private extractCashoutExternalId(payload: any): string | null {
    return (
      payload?.MessageId ||
      payload?.messageId ||
      payload?.paymentRef ||
      payload?.payment_id ||
      payload?.paymentId ||
      null
    );
  }

  private extractCashoutReference(payload: any, fallbackReference: string): string {
    return (
      payload?.transaction_id ||
      payload?.reference ||
      payload?.orderId ||
      payload?.order_id ||
      fallbackReference
    );
  }

  private mapCapturedCashoutStatus(payload: any): 'requested' | 'processing' | 'completed' | 'failed' {
    const rawStatus = String(payload?.Status || payload?.status || '').toLowerCase();
    const errorCode = payload?.ErrorCode;

    if (errorCode !== undefined && errorCode !== 200) {
      return 'failed';
    }

    switch (rawStatus) {
      case 'success':
      case 'successful':
      case 'completed':
      case 'approved':
        return 'completed';
      case 'failed':
      case 'rejected':
      case 'error':
      case 'cancelled':
      case 'expired':
        return 'failed';
      case 'processing':
      case 'pending':
      case 'requested':
      case 'initiated':
        return 'processing';
      default:
        return 'processing';
    }
  }

  private extractCashoutFailureReason(payload: any): string | null {
    return payload?.ErrorMessage || payload?.message || payload?.body || null;
  }

}
