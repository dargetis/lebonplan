import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';

import {
    PaymentService,
    PaymentRequestData,
    PaymentResponse,
    SendMoneyToSellerRequest,
    SendMoneyToSellerResponse
} from '../../application/ports/payment.service';

@Injectable()
export class HttpPaymentService implements PaymentService {
    private readonly baseUrl: string;
    private readonly apiToken: string;

    constructor(private readonly logger: LoggerService) {
        this.baseUrl = process.env.PAYMENT_SERVICE_URL || 'http://localhost:3002';
        this.apiToken = process.env.PAYMENT_SERVICE_TOKEN || 'dev-token';
    }
    sendMoneyToSeller(request: SendMoneyToSellerRequest): Promise<SendMoneyToSellerResponse> {
        throw new Error('Method not implemented.');
    }
    getSellerTransferStatus(transferId: string): Promise<any> {
        throw new Error('Method not implemented.');
    }
    isAvailable(): Promise<boolean> {
        throw new Error('Method not implemented.');
    }

    async createPaymentRequest(data: PaymentRequestData): Promise<PaymentResponse> {
        this.logger.info('Creating payment request via HTTP', {
            orderId: data.orderId,
            amount: data.amount,
            buyerPhone: data.buyerPhone,
            baseUrl: this.baseUrl
        });

        try {
            // Appel HTTP vers Payment Service
            const response = await fetch(`${this.baseUrl}/v1/payments/create`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiToken}`,
                    'X-Service-Name': 'escrow-sales-service'
                },
                body: JSON.stringify({
                    orderId: data.orderId,
                    buyerId: data.buyerId,
                    amount: data.amount,
                    buyerEmail: data.buyerEmail,
                    buyerPhone: data.buyerPhone,
                    description: data.description,
                    metadata: data.metadata,
                    callbackUrl: `${process.env.BASE_URL}/webhooks/payment-confirmed`,
                    returnUrl: `${process.env.FRONTEND_URL}/orders/${data.orderId}/payment-success`
                }),
                signal: AbortSignal.timeout(10000) // 10 secondes timeout
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Payment Service HTTP error: ${response.status} - ${errorText}`);
            }

            const paymentData = await response.json();

            this.logger.info('Payment request created successfully via HTTP', {
                paymentRequestId: paymentData.paymentRequestId,
                provider: paymentData.provider,
                hasUrl: !!paymentData.paymentUrl,
                orderId: data.orderId
            });

            return {
                paymentRequestId: paymentData.paymentRequestId,
                paymentUrl: paymentData.paymentUrl,
                provider: paymentData.provider,
                instructions: paymentData.instructions,
                expiresAt: new Date(paymentData.expiresAt)
            };

        } catch (error) {
            this.logger.error('Failed to create payment request via HTTP', error as Error, {
                orderId: data.orderId,
                baseUrl: this.baseUrl
            });

            // Re-throw avec message plus clair
            if (error instanceof TypeError && error.message.includes('fetch')) {
                throw new Error('Payment Service is unreachable. Please try again later.');
            }

            throw error;
        }
    }
}

// Service alternatif pour gRPC (si nécessaire plus tard)
@Injectable()
export class GrpcPaymentService implements PaymentService {
    constructor(private readonly logger: LoggerService) { }
    sendMoneyToSeller(request: SendMoneyToSellerRequest): Promise<SendMoneyToSellerResponse> {
        throw new Error('Method not implemented.');
    }
    getSellerTransferStatus(transferId: string): Promise<any> {
        throw new Error('Method not implemented.');
    }
    isAvailable(): Promise<boolean> {
        throw new Error('Method not implemented.');
    }

    async createPaymentRequest(data: PaymentRequestData): Promise<PaymentResponse> {
        // TODO: Implémenter avec gRPC client
        this.logger.warn('GrpcPaymentService not implemented yet, falling back to HTTP');
        throw new Error('GrpcPaymentService not implemented yet');
    }
}