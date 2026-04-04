import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { LoggerService } from '@lebonplan/shared-logging';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import {
  PaymentRequestData,
  PaymentResponse,
  PaymentService,
  SendMoneyToSellerRequest,
  SendMoneyToSellerResponse,
} from '../../application/ports/payment.service';

type CreatePaymentRequestReply = {
  paymentId: string;
  paymentUrl?: string;
  operator: string;
  expiresAt: string;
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

  async createPaymentRequest(data: PaymentRequestData): Promise<PaymentResponse> {
    this.logger.info('Creating payment request via Kafka RPC', {
      orderId: data.orderId,
      amount: data.amount,
      buyerPhone: data.buyerPhone,
    });

    const response = await firstValueFrom(
      this.client
        .send<CreatePaymentRequestReply>(
          KAFKA_RPC_PATTERNS['payments-service'].CREATE_PAYMENT_REQUEST,
          {
            userId: data.buyerId,
            orderId: data.orderId,
            amount: data.amount,
            phoneNumber: data.paymentPhone || data.buyerPhone,
            paymentMethod: data.paymentMethod,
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

    return {
      paymentRequestId: response.paymentId,
      paymentUrl: response.paymentUrl,
      provider: response.operator,
      instructions: this.generateInstructions(response.operator, response.paymentUrl),
      expiresAt: new Date(response.expiresAt),
    };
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

  private generateInstructions(operator: string, paymentUrl?: string): string {
    if (paymentUrl) {
      return `Cliquez sur le lien pour effectuer le paiement via ${operator}`;
    }

    return `Verifiez votre telephone pour recevoir la demande de paiement ${operator}`;
  }
}
