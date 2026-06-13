import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import {
  TransportedResult,
  createTransportSnapshot,
} from '@lebonplan/shared-http';
import {
  PaymentRequestData,
  PaymentResponse,
  PaymentRequestTransportResult,
  PaymentService,
  SendMoneyToSellerRequest,
  SendMoneyToSellerResponse,
} from '../../application/ports/payment.service';

type CreatePaymentRequestReplyData = {
  paymentId: string;
  paymentUrl?: string;
  operator: string;
  expiresAt: string;
  walletOnly?: boolean;
  walletAmountAppliedInCents?: number;
  remainingAmountInCents?: number;
};

@Injectable()
export class PaymentKafkaService implements PaymentService, OnModuleInit {
  constructor(
    @Inject('PAYMENTS_RPC_CLIENT') private readonly client: ClientKafka,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.client.subscribeToResponseOf(KAFKA_RPC_PATTERNS['payments-service'].CREATE_PAYMENT_REQUEST);
    await this.client.connect();
  }

  /**
   * The RPC layer returns an explicit transported result so escrow can preserve
   * provider details instead of depending on implicit RPC exception mapping.
   */
  async createPaymentRequest(data: PaymentRequestData): Promise<PaymentRequestTransportResult> {
    this.logger.info('Creating payment request via Kafka RPC', {
      orderId: data.orderId,
      amount: data.amount,
      buyerPhone: data.buyerPhone,
    });

    try {
      const walletAmount = Math.max(0, Math.floor(data.walletAmountToApplyInCents ?? 0));
      const walletOnly = walletAmount > 0 && walletAmount >= data.amount;

      const response = await firstValueFrom(
        this.client
          .send<TransportedResult<CreatePaymentRequestReplyData>>(
            KAFKA_RPC_PATTERNS['payments-service'].CREATE_PAYMENT_REQUEST,
            {
              userId: data.buyerId,
              orderId: data.orderId,
              amount: data.amount,
              ...(walletOnly
                ? {}
                : { phoneNumber: data.paymentPhone || data.buyerPhone }),
              paymentMethod: data.paymentMethod,
              walletAmountToApplyInCents: data.walletAmountToApplyInCents,
              correlationId: this.logger.getCorrelationId(),
            },
          )
          .pipe(
            timeout(10000),
            catchError((error) => {
              this.logger.error('Payment Kafka RPC failed', error, {
                orderId: data.orderId,
              });
              throw error;
            }),
          ),
      );

      if (!response.ok) {
        return response;
      }

      return {
        ok: true,
        data: {
          paymentRequestId: response.data.paymentId,
          paymentUrl: response.data.paymentUrl,
          provider: response.data.operator,
          instructions: this.generateInstructions(
            response.data.operator,
            response.data.paymentUrl,
            response.data.walletOnly,
          ),
          expiresAt: new Date(response.data.expiresAt),
          walletOnly: response.data.walletOnly,
          walletAmountAppliedInCents: response.data.walletAmountAppliedInCents,
          remainingAmountInCents: response.data.remainingAmountInCents,
        },
        trace: response.trace,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Payment Kafka RPC failed';
      const snapshot = createTransportSnapshot({
        statusCode: 504,
        body: { message },
        correlationId: this.logger.getCorrelationId(),
        node: {
          system: 'lebonplan',
          component: 'escrow-sales-service',
          role: 'transport',
          operation: 'escrow.payment.kafka-rpc.create-payment-request',
          transport: 'kafka-rpc',
        },
      });

      return {
        ok: false,
        error: snapshot,
        trace: [snapshot],
      };
    }
  }

  async sendMoneyToSeller(_request: SendMoneyToSellerRequest): Promise<SendMoneyToSellerResponse> {
    throw new Error('Method not implemented.');
  }

  async getSellerTransferStatus(_transferId: string): Promise<any> {
    return null;
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  private generateInstructions(operator: string, paymentUrl?: string, walletOnly?: boolean): string {
    if (walletOnly || operator === 'wallet') {
      return 'Paiement effectué avec votre solde. Aucune action supplémentaire requise.';
    }

    if (paymentUrl) {
      return `Cliquez sur le lien pour effectuer le paiement via ${operator}`;
    }

    return `Verifiez votre telephone pour recevoir la demande de paiement ${operator}`;
  }
}
