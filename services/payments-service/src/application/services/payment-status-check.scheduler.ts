import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { LoggerService, WithCorrelation } from '@lebonplan/shared-logging';
import { OMPaymentClient, MoMoPaymentClient, OMPayoutClient, MoMoPayoutClient } from '@lebonplan/shared-ynote';
import { PaymentRepository } from '../../repositories/payment.repository';
import { CashoutRepository } from '../../repositories/cashout.repository';
import { ConfigHierarchyService } from './config-hierarchy.service';
import { and, inArray, isNotNull, lt } from 'drizzle-orm';
import { payments } from '../../database/schema/payments.schema';
import { cashouts } from '../../database/schema/cashouts.schema';
import { Inject } from '@nestjs/common';
import { DrizzleAsyncProvider } from '../../database/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

/**
 * Vérifie proactivement le statut des transactions pending/processing
 * auprès de l'API Paynote, en complément du mécanisme de webhooks.
 *
 * Nécessaire car les webhooks Paynote ne sont pas garantis (réseau, délai).
 * Interroge uniquement les transactions ayant un externalPaymentId (i.e. bien
 * soumises au provider) et âgées de plus de 2 minutes (laisser le temps au webhook d'arriver).
 */
@Injectable()
export class PaymentStatusCheckScheduler {
  constructor(
    @Inject(DrizzleAsyncProvider) private readonly db: NodePgDatabase,
    private readonly paymentRepository: PaymentRepository,
    private readonly cashoutRepository: CashoutRepository,
    private readonly configHierarchy: ConfigHierarchyService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService,
  ) {}

  @Cron('*/2 * * * *')
  @WithCorrelation()
  async checkPendingPayments(): Promise<void> {
    const minAgeMs = 2 * 60 * 1000;
    const cutoff = new Date(Date.now() - minAgeMs);

    const rows = await this.db
      .select()
      .from(payments)
      .where(
        and(
          inArray(payments.status, ['pending', 'processing']),
          isNotNull(payments.externalPaymentId),
          lt(payments.createdAt, cutoff),
        ),
      );

    this.logger.info('PaymentStatusCheckScheduler: payments scan', {
      found: rows.length,
      cutoff: cutoff.toISOString(),
    });

    if (rows.length === 0) return;

    for (const payment of rows) {
      this.logger.info('PaymentStatusCheckScheduler: checking payment', {
        paymentId: payment.id,
        reference: payment.reference,
        paymentMethod: payment.paymentMethod,
        status: payment.status,
        createdAt: payment.createdAt,
        externalPaymentId: payment.externalPaymentId,
      });
      try {
        if (payment.paymentMethod === 'orange_money') {
          await this.checkOrangePayment(payment);
        } else if (payment.paymentMethod === 'mtn_momo') {
          await this.checkMtnPayment(payment);
        }
      } catch (error) {
        this.logger.error('PaymentStatusCheckScheduler: error checking payment', error as Error, {
          paymentId: payment.id,
          paymentMethod: payment.paymentMethod,
        });
      }
    }
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  @WithCorrelation()
  async checkPendingCashouts(): Promise<void> {
    const minAgeMs = 2 * 60 * 1000;
    const cutoff = new Date(Date.now() - minAgeMs);

    const rows = await this.db
      .select()
      .from(cashouts)
      .where(
        and(
          inArray(cashouts.status, ['requested', 'processing']),
          isNotNull(cashouts.externalCashoutId),
          lt(cashouts.createdAt, cutoff),
        ),
      );

    this.logger.info('PaymentStatusCheckScheduler: cashouts scan', {
      found: rows.length,
      cutoff: cutoff.toISOString(),
    });

    if (rows.length === 0) return;

    for (const cashout of rows) {
      try {
        if (cashout.cashoutMethod === 'orange_money') {
          await this.checkOrangeCashout(cashout);
        } else if (cashout.cashoutMethod === 'mtn_momo') {
          await this.checkMtnCashout(cashout);
        }
      } catch (error) {
        this.logger.error('PaymentStatusCheckScheduler: error checking cashout', error as Error, {
          cashoutId: cashout.id,
          cashoutMethod: cashout.cashoutMethod,
        });
      }
    }
  }

  /**
   * Résolution à la demande du statut d'un paiement (hors cron).
   * Utilisé par l'endpoint de vérification instantanée déclenché par le frontend :
   * interroge immédiatement le provider (Orange/MTN) et applique le résultat
   * (mise à jour DB + émission de l'événement payment.completed/failed).
   *
   * Idempotent : ne fait rien si le paiement est déjà dans un état terminal ou
   * s'il n'a pas encore d'externalPaymentId (paiement non soumis au provider).
   */
  async resolvePaymentNow(payment: typeof payments.$inferSelect): Promise<void> {
    if (payment.status !== 'pending' && payment.status !== 'processing') {
      return;
    }
    if (!payment.externalPaymentId) {
      return;
    }

    if (payment.paymentMethod === 'orange_money') {
      await this.checkOrangePayment(payment);
    } else if (payment.paymentMethod === 'mtn_momo') {
      await this.checkMtnPayment(payment);
    }
  }

  // ─── Payments ────────────────────────────────────────────────────────────────

  private async checkOrangePayment(payment: typeof payments.$inferSelect): Promise<void> {
    // Le status check Orange nécessite le payToken (pas le txnid stocké dans externalPaymentId)
    const payToken = (payment.metadata as Record<string, unknown>)?.payToken as string | undefined;
    if (!payToken) {
      this.logger.debug('PaymentStatusCheckScheduler: no payToken in metadata, skipping Orange payment', {
        paymentId: payment.id,
      });
      return;
    }

    const config = await this.getOMPaymentConfig();
    const client = new OMPaymentClient(
      {
        apiUrl: config.apiUrl,
        username: config.customerKey,
        password: config.customerSecret,
        xAuthToken: config.xAuthToken ?? '',
        channelUserMsisdn: config.channelUserMsisdn ?? '',
        pin: config.pin ?? '',
      },
      { timeout: 15000, correlationId: payment.id, logger: this.logger },
    );

    const result = await client.getPaymentStatus(payToken);
    await this.applyPaymentStatusResult(payment, result.status);
  }

  private async checkMtnPayment(payment: typeof payments.$inferSelect): Promise<void> {
    const config = await this.getMoMoConfig();
    const client = new MoMoPaymentClient(
      {
        apiUrl: config.apiUrl,
        tokenUrl: config.tokenUrl,
        customerKey: config.customerKey,
        customerSecret: config.customerSecret,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
      },
      { timeout: 15000, correlationId: payment.id, logger: this.logger },
    );

    const result = await client.getPaymentStatus(payment.externalPaymentId!);
    await this.applyPaymentStatusResult(payment, result.status);
  }

  private async applyPaymentStatusResult(
    payment: typeof payments.$inferSelect,
    providerStatus: 'pending' | 'processing' | 'success' | 'failed',
  ): Promise<void> {
    if (providerStatus === 'pending' || providerStatus === 'processing') {
      return; // Pas encore terminé — le timeout scheduler prendra le relais si trop long
    }

    const newStatus = providerStatus === 'success' ? 'completed' : 'failed';

    await this.paymentRepository.updateStatus(payment.id, newStatus as any);

    this.logger.info('PaymentStatusCheckScheduler: payment status resolved', {
      paymentId: payment.id,
      reference: payment.reference,
      previousStatus: payment.status,
      newStatus,
    });

    if (newStatus === 'completed') {
      await this.kafkaProducer.sendPaymentCompleted(
        {
          paymentId: payment.id,
          orderId: payment.orderId,
          amount: payment.amount,
          currency: payment.currency,
          paymentMethod: payment.paymentMethod,
          transactionId: payment.externalPaymentId,
          provider: payment.paymentMethod,
          paidAt: new Date().toISOString(),
          buyerId: payment.userId,
          metadata: {
            reference: payment.reference,
            phoneNumber: payment.phoneNumber,
            resolvedBy: 'payments-service.status-check-scheduler',
          },
        },
        this.logger.getCorrelationId(),
      );
    } else {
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
          failureReason: 'Payment failed (status check)',
          metadata: {
            reference: payment.reference,
            phoneNumber: payment.phoneNumber,
            resolvedBy: 'payments-service.status-check-scheduler',
          },
        },
        this.logger.getCorrelationId(),
      );
    }
  }

  // ─── Cashouts ────────────────────────────────────────────────────────────────

  private async checkOrangeCashout(cashout: typeof cashouts.$inferSelect): Promise<void> {
    const config = await this.getOMCashoutConfig();
    const client = new OMPayoutClient(
      {
        apiUrl: config.apiUrl,
        tokenUrl: config.tokenUrl,
        customerKey: config.customerKey,
        customerSecret: config.customerSecret,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
      },
      { timeout: 15000, correlationId: cashout.id, logger: this.logger },
    );

    try {
      const result = await client.getPayoutStatus(cashout.externalCashoutId!);
      await this.applyCashoutStatusResult(cashout, result.status);
    } catch (error: any) {
      if (error?.status === 404 || error?.statusCode === 404 || error?.response?.status === 404) {
        this.logger.debug('PaymentStatusCheckScheduler: Orange cashout still pending', {
          cashoutId: cashout.id,
          externalCashoutId: cashout.externalCashoutId,
        });
        return;
      }
      throw error;
    }
  }

  private async checkMtnCashout(cashout: typeof cashouts.$inferSelect): Promise<void> {
    const config = await this.getMoMoCashoutConfig();
    const client = new MoMoPayoutClient(
      {
        apiUrl: config.apiUrl,
        tokenUrl: config.tokenUrl,
        customerKey: config.customerKey,
        customerSecret: config.customerSecret,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
      },
      { timeout: 15000, correlationId: cashout.id, logger: this.logger },
    );

    const result = await client.getPayoutStatus(cashout.externalCashoutId!);
    await this.applyCashoutStatusResult(cashout, result.status);
  }

  private async applyCashoutStatusResult(
    cashout: typeof cashouts.$inferSelect,
    providerStatus: 'pending' | 'processing' | 'success' | 'failed',
  ): Promise<void> {
    if (providerStatus === 'pending' || providerStatus === 'processing') {
      return;
    }

    const newStatus = providerStatus === 'success' ? 'completed' : 'failed';

    await this.cashoutRepository.update(cashout.id, {
      status: newStatus,
      processedAt: new Date(),
      ...(newStatus === 'failed' && { failureReason: 'Cashout failed (status check)' }),
    });

    this.logger.info('PaymentStatusCheckScheduler: cashout status resolved', {
      cashoutId: cashout.id,
      reference: cashout.reference,
      previousStatus: cashout.status,
      newStatus,
    });
  }

  // ─── Config helpers (même pattern que les use cases) ─────────────────────────

  private async getOMPaymentConfig() {
    const apiUrl = await this.configHierarchy.get<string>('YNOTE_ORANGE_DIRECT_API_URL');
    const customerKey = await this.configHierarchy.get<string>('YNOTE_ORANGE_CUSTOMER_KEY');
    const customerSecret = await this.configHierarchy.get<string>('YNOTE_ORANGE_CUSTOMER_SECRET');
    const xAuthToken = await this.configHierarchy.get<string>('YNOTE_ORANGE_DIRECT_X_AUTH_TOKEN');
    const channelUserMsisdn = await this.configHierarchy.get<string>('YNOTE_ORANGE_DIRECT_CHANNEL_USER_MSISDN');
    const pin = await this.configHierarchy.get<string>('YNOTE_ORANGE_DIRECT_PIN');

    if (!apiUrl || !customerKey || !customerSecret) {
      throw new Error('Orange Money payment config incomplete');
    }
    return { apiUrl, customerKey, customerSecret, xAuthToken, channelUserMsisdn, pin };
  }

  private async getMoMoConfig() {
    const apiUrl = await this.configHierarchy.get<string>('YNOTE_MTN_API_URL');
    const tokenUrl = await this.configHierarchy.get<string>('YNOTE_MTN_TOKEN_URL');
    const customerKey = await this.configHierarchy.get<string>('YNOTE_MTN_CUSTOMER_KEY');
    const customerSecret = await this.configHierarchy.get<string>('YNOTE_MTN_CUSTOMER_SECRET');
    const clientId = await this.configHierarchy.get<string>('YNOTE_MTN_CLIENT_ID');
    const clientSecret = await this.configHierarchy.get<string>('YNOTE_MTN_CLIENT_SECRET');

    if (!apiUrl || !tokenUrl || !customerKey || !customerSecret || !clientId || !clientSecret) {
      throw new Error('MTN MoMo config incomplete');
    }
    return { apiUrl, tokenUrl, customerKey, customerSecret, clientId, clientSecret };
  }

  private async getOMCashoutConfig() {
    const apiUrl = await this.configHierarchy.get<string>('YNOTE_ORANGE_API_URL');
    const tokenUrl = await this.configHierarchy.get<string>('YNOTE_ORANGE_TOKEN_URL');
    const customerKey = await this.configHierarchy.get<string>('YNOTE_ORANGE_CUSTOMER_KEY');
    const customerSecret = await this.configHierarchy.get<string>('YNOTE_ORANGE_CUSTOMER_SECRET');
    const clientId = await this.configHierarchy.get<string>('YNOTE_ORANGE_CLIENT_ID');
    const clientSecret = await this.configHierarchy.get<string>('YNOTE_ORANGE_CLIENT_SECRET');

    if (!apiUrl || !tokenUrl || !customerKey || !customerSecret || !clientId || !clientSecret) {
      throw new Error('Orange cashout config incomplete');
    }
    return { apiUrl, tokenUrl, customerKey, customerSecret, clientId, clientSecret };
  }

  private async getMoMoCashoutConfig() {
    return this.getMoMoConfig(); // Même config que payment MTN
  }
}
