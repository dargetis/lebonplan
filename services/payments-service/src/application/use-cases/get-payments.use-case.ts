import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { PaymentRepository } from '../../repositories/payment.repository';

export interface GetPaymentsQuery {
  limit?: number;
  offset?: number;
  status?: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
}

export interface PaymentResponse {
  id: string;
  reference: string;
  orderId: string;
  userId: string;
  amount: number;
  currency: string;
  phoneNumber?: string;
  paymentMethod: string;
  attemptCount: number;
  externalPaymentId?: string;
  metadata?: Record<string, unknown>;
  status: string;
  description?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface GetPaymentsResponse {
  payments: PaymentResponse[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

@Injectable()
export class GetPaymentsUseCase {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly logger: LoggerService
  ) { }

  async execute(query: GetPaymentsQuery): Promise<GetPaymentsResponse> {
    const startTime = Date.now();

    this.logger.logUseCaseStart('GetPaymentsUseCase', {
      limit: query.limit,
      offset: query.offset,
      status: query.status
    });

    try {
      const limit = query.limit || 10;
      const offset = query.offset || 0;

      // Récupérer les payments
      const allPayments = await this.paymentRepository.findAll(
        limit,
        offset,
        query.status
      );

      // Compter le total
      const total = await this.paymentRepository.count(query.status);

      const hasMore = offset + limit < total;

      // Mapper vers PaymentResponse
      const payments: PaymentResponse[] = allPayments.map(payment => ({
        id: payment.id,
        reference: payment.reference,
        orderId: payment.orderId,
        userId: payment.userId,
        amount: payment.amount,
        currency: payment.currency,
        paymentMethod: payment.paymentMethod,
        phoneNumber: payment.phoneNumber || undefined,
        attemptCount: payment.attemptCount,
        externalPaymentId: payment.externalPaymentId || undefined,
        metadata: (payment.metadata as Record<string, unknown>) || undefined,
        status: payment.status,
        description: payment.description || undefined,
        createdAt: payment.createdAt,
        updatedAt: payment.updatedAt
      }));

      const response: GetPaymentsResponse = {
        payments,
        pagination: {
          total,
          limit,
          offset,
          hasMore
        }
      };

      const duration = Date.now() - startTime;
      this.logger.logUseCaseEnd('GetPaymentsUseCase', true, duration, {
        paymentCount: payments.length,
        total
      });

      return response;

    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.logUseCaseEnd('GetPaymentsUseCase', false, duration);

      this.logger.error('Unexpected error in GetPaymentsUseCase', error as Error, {
        limit: query.limit,
        offset: query.offset,
        status: query.status
      });

      throw error;
    }
  }
}
