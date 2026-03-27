/**
 * Convention de nommage des services d'appels externes :
 * 
 * Fichier : {microservice}.{protocol}.service.ts
 * Classe  : {Microservice}{Protocol}Service
 * 
 * Exemples :
 * - announce.http.service.ts     → AnnounceHttpService
 * - announce.kafka.service.ts    → AnnounceKafkaService
 * - announce.mock.service.ts     → AnnounceMockService
 * - payment.http.service.ts      → PaymentHttpService
 * - payment.mock.service.ts      → PaymentMockService
 * 
 * Protocoles supportés : http, kafka, mock, grpc, tcp, etc.
 */

import { Injectable } from '@nestjs/common';
import {
    createSharedHttpClient,
    SharedHttpClient,
    SharedHttpError,
} from '@lebonplan/shared-http';
import { LoggerService } from '@lebonplan/shared-logging';

import {
    PaymentService,
    PaymentRequestData,
    PaymentResponse,
    SendMoneyToSellerRequest,
    SendMoneyToSellerResponse,
} from '../../application/ports/payment.service';

interface PaymentRequestResponse {
    paymentId: string;
    paymentUrl: string;
    operator: string;
    expiresAt: string;
}

@Injectable()
export class PaymentHttpService implements PaymentService {
    private readonly baseUrl: string;
    private readonly apiToken: string;
    private readonly httpClient: SharedHttpClient;

    constructor(private readonly logger: LoggerService) {
        const paymentServiceBaseUrl = (process.env.PAYMENTS_SERVICE_BASE_URL || 'http://127.0.0.1:3006').replace(/\/+$/, '');
        const paymentServiceUrlPrefix = (process.env.PAYMENTS_SERVICE_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');
        this.baseUrl = paymentServiceUrlPrefix ? `${paymentServiceBaseUrl}/${paymentServiceUrlPrefix}` : paymentServiceBaseUrl;
        this.apiToken = process.env.PAYMENT_SERVICE_TOKEN || 'dev-token';
        this.httpClient = createSharedHttpClient({
            serviceName: 'escrow-sales-service',
            baseUrl: this.baseUrl,
            timeoutMs: 10000,
            retry: {
                retries: 2,
                baseDelayMs: 300,
            },
            breaker: {
                enabled: true,
                errorThresholdPercentage: 50,
                resetTimeoutMs: 15000,
            },
            defaultHeaders: {
                Authorization: `Bearer ${this.apiToken}`,
            },
            logger: {
                debug: (message, meta) => this.logger.debug(message, meta),
                info: (message, meta) => this.logger.info(message, meta),
                warn: (message, meta) => this.logger.warn(message, meta),
                error: (message, error, meta) => this.logger.error(message, error, meta),
            },
        });
    }

    sendMoneyToSeller(
        _request: SendMoneyToSellerRequest,
    ): Promise<SendMoneyToSellerResponse> {
        void _request;
        throw new Error('Method not implemented.');
    }

    getSellerTransferStatus(_transferId: string): Promise<any> {
        throw new Error('Method not implemented.');
    }

    isAvailable(): Promise<boolean> {
        throw new Error('Method not implemented.');
    }

    async createPaymentRequest(
        data: PaymentRequestData,
    ): Promise<PaymentResponse> {
        this.logger.info('Creating payment request via HTTP', {
            orderId: data.orderId,
            amount: data.amount,
            buyerPhone: data.buyerPhone,
            baseUrl: this.baseUrl,
        });

        try {
            const detectedPaymentMethod = this.detectPaymentMethod(data.buyerPhone);

            const paymentPayload: any = {
                userId: data.buyerId,
                orderId: data.orderId,
                amount: data.amount,
                phoneNumber: data.buyerPhone,
            };

            if (detectedPaymentMethod) {
                paymentPayload.paymentMethod = detectedPaymentMethod;
                this.logger.info('Payment method detected and included', {
                    phoneNumber: data.buyerPhone,
                    paymentMethod: detectedPaymentMethod,
                    orderId: data.orderId
                });
            } else {
                this.logger.info('No payment method detected, letting payment service auto-detect', {
                    phoneNumber: data.buyerPhone,
                    orderId: data.orderId
                });
            }

            const paymentData = await this.httpClient.post<PaymentRequestResponse>(
                '/payment-requests',
                paymentPayload,
            );

            this.logger.info('Payment request created successfully via HTTP', {
                paymentId: paymentData.paymentId,
                operator: paymentData.operator,
                hasUrl: !!paymentData.paymentUrl,
                orderId: data.orderId,
            });

            return {
                paymentRequestId: paymentData.paymentId,
                paymentUrl: paymentData.paymentUrl,
                provider: paymentData.operator,
                instructions: this.generateInstructions(
                    paymentData.operator,
                    paymentData.paymentUrl,
                ),
                expiresAt: new Date(paymentData.expiresAt),
            };
        } catch (error) {
            this.logger.error(
                'Failed to create payment request via HTTP',
                error as Error,
                {
                    orderId: data.orderId,
                    baseUrl: this.baseUrl,
                },
            );

            if (error instanceof SharedHttpError && error.status === 422) {
                const details = typeof error.details === 'string' ? error.details : error.message;
                throw new Error(details);
            }

            if (error instanceof SharedHttpError && error.status === undefined) {
                throw new Error(
                    'Payment Service is unreachable. Please try again later.',
                );
            }

            throw error;
        }
    }

    private detectPaymentMethod(phoneNumber: string): string | undefined {
        const cleanPhone = phoneNumber.replace(/\D/g, '');

        if (
            cleanPhone.startsWith('655') ||
            cleanPhone.startsWith('656') ||
            cleanPhone.startsWith('657') ||
            cleanPhone.startsWith('658') ||
            cleanPhone.startsWith('659')
        ) {
            return 'orange_money';
        }

        if (
            cleanPhone.startsWith('670') ||
            cleanPhone.startsWith('671') ||
            cleanPhone.startsWith('672') ||
            cleanPhone.startsWith('673') ||
            cleanPhone.startsWith('674') ||
            cleanPhone.startsWith('675') ||
            cleanPhone.startsWith('676') ||
            cleanPhone.startsWith('677') ||
            cleanPhone.startsWith('678') ||
            cleanPhone.startsWith('679')
        ) {
            return 'mtn_momo';
        }

        return undefined;
    }

    private generateInstructions(operator: string, paymentUrl?: string): string {
        if (paymentUrl) {
            return `Cliquez sur le lien pour effectuer le paiement via ${operator}`;
        } else {
            return `Vérifiez votre téléphone pour recevoir la demande de paiement ${operator}`;
        }
    }
}
