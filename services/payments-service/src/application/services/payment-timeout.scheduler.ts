import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { LoggerService, WithCorrelation } from '@lebonplan/shared-logging';
import { PaymentRepository } from '../../repositories/payment.repository';
import { ConfigHierarchyService } from './config-hierarchy.service';
import { WalletPaymentService } from './wallet-payment.service';

@Injectable()
export class PaymentTimeoutScheduler {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly configHierarchy: ConfigHierarchyService,
    private readonly walletPaymentService: WalletPaymentService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Regularly expires stale payment requests that never received a terminal
   * provider callback. We persist them as `cancelled` locally so late webhooks
   * are ignored, then emit the existing PAYMENT_FAILED event so escrow keeps
   * its current failure-handling flow.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  @WithCorrelation()
  async cancelTimedOutPayments(): Promise<void> {
    const timeoutMinutes = await this.resolveTimeoutMinutes();
    const cutoff = new Date(Date.now() - timeoutMinutes * 60 * 1000);
    const stalePayments = await this.paymentRepository.findTimedOutPaymentsBefore(cutoff);

    this.logger.info('PaymentTimeoutScheduler: payments scan', {
      found: stalePayments.length,
      cutoff: cutoff.toISOString(),
      timeoutMinutes,
    });

    if (stalePayments.length === 0) {
      return;
    }

    for (const payment of stalePayments) {
      try {
        await this.paymentRepository.update(payment.id, {
          status: 'cancelled',
          description: this.appendTimeoutNote(payment.description, timeoutMinutes),
        });

        // Libérer un éventuel hold wallet associé à ce paiement expiré.
        await this.walletPaymentService
          .releaseFromPayment(payment, 'payment_timeout')
          .catch((releaseError) => {
            this.logger.error('Failed to release wallet hold on payment timeout', releaseError as Error, {
              paymentId: payment.id,
              orderId: payment.orderId,
            });
          });

        await this.kafkaProducer.sendPaymentFailed(
          {
            paymentId: payment.id,
            orderId: payment.orderId,
            amount: payment.amount,
            currency: payment.currency,
            paymentMethod: payment.paymentMethod,
            transactionId: payment.externalPaymentId,
            provider: payment.paymentMethod,
            failedAt: new Date().toISOString(),
            buyerId: payment.userId,
            failureReason: `Payment session expired after ${timeoutMinutes} minutes`,
            metadata: {
              reference: payment.reference,
              phoneNumber: payment.phoneNumber,
              timeoutMinutes,
              timeoutTriggeredBy: 'payments-service.scheduler',
              previousStatus: payment.status,
            },
          },
          this.logger.getCorrelationId(),
        );

        this.logger.warn('Timed out payment cancelled automatically', {
          paymentId: payment.id,
          orderId: payment.orderId,
          timeoutMinutes,
          previousStatus: payment.status,
        });
      } catch (error) {
        this.logger.error('Failed to cancel timed out payment', error as Error, {
          paymentId: payment.id,
          orderId: payment.orderId,
          timeoutMinutes,
        });
      }
    }
  }

  private async resolveTimeoutMinutes(): Promise<number> {
    const configured = await this.configHierarchy.get<number | string>(
      'default_payment_timeout_minutes',
      15,
    );
    const parsed =
      typeof configured === 'number' ? configured : Number.parseInt(String(configured), 10);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 15;
    }

    return parsed;
  }

  private appendTimeoutNote(description: string | null, timeoutMinutes: number): string {
    const note = `[${new Date().toISOString()}] Auto-cancelled after ${timeoutMinutes} minutes without terminal provider callback`;
    return description ? `${description}\n${note}` : note;
  }
}
