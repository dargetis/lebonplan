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
import { LoggerService } from '@lebonplan/shared-logging';

import {
    PaymentService,
    PaymentRequestData,
    PaymentResponse,
    SendMoneyToSellerRequest,
    SendMoneyToSellerResponse,
} from '../../application/ports/payment.service';

// Interfaces pour typer les réponses HTTP du service payments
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

    constructor(private readonly logger: LoggerService) {
        const paymentServiceBaseUrl = (process.env.PAYMENTS_SERVICE_BASE_URL || 'http://127.0.0.1:3006').replace(/\/+$/, '');
        const paymentServiceUrlPrefix = (process.env.PAYMENTS_SERVICE_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');
        this.baseUrl = paymentServiceUrlPrefix ? `${paymentServiceBaseUrl}/${paymentServiceUrlPrefix}` : paymentServiceBaseUrl;
        this.apiToken = process.env.PAYMENT_SERVICE_TOKEN || 'dev-token';
    }

    sendMoneyToSeller(
        _request: SendMoneyToSellerRequest,
    ): Promise<SendMoneyToSellerResponse> {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        void _request;
        throw new Error('Method not implemented.');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
            // Détecter la méthode de paiement
            const detectedPaymentMethod = this.detectPaymentMethod(data.buyerPhone);

            // Préparer le payload de base
            const paymentPayload: any = {
                // Mapping vers le vrai contrat du service payments
                userId: data.buyerId,
                orderId: data.orderId,
                amount: data.amount, // Déjà en centimes
                phoneNumber: data.buyerPhone,
            };

            // Ajouter la méthode de paiement seulement si elle a été détectée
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

            // Appel HTTP vers Payment Service - VRAI ENDPOINT
            const response = await fetch(`${this.baseUrl}/payment-requests`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.apiToken}`,
                    'X-Service-Name': 'escrow-sales-service',
                },
                body: JSON.stringify(paymentPayload),
                signal: AbortSignal.timeout(10000), // 10 secondes timeout
            });

            if (!response.ok) {
                const errorText = await response.text();
                let errorMessage = errorText;
                let errorCode: string | undefined;

                // Essayer d'extraire le message d'erreur du JSON
                try {
                    const errorJson = JSON.parse(errorText);
                    if (errorJson.message) {
                        errorMessage = errorJson.message;
                    }
                    if (errorJson.statusCode) {
                        errorCode = String(errorJson.statusCode);
                    }
                } catch (parseError) {
                    // Si ce n'est pas du JSON, utiliser le texte tel quel
                }

                // Pour les erreurs métier (422), propager directement le message explicite
                if (response.status === 422) {
                    // Le message métier de Y-Note est déjà dans errorMessage
                    throw new Error(errorMessage);
                }

                // Pour les autres erreurs, inclure le code HTTP dans le message
                throw new Error(
                    `Payment Service HTTP error: ${response.status} - ${errorMessage}`,
                );
            }

            const paymentData = (await response.json()) as PaymentRequestResponse;

            this.logger.info('Payment request created successfully via HTTP', {
                paymentId: paymentData.paymentId,
                operator: paymentData.operator,
                hasUrl: !!paymentData.paymentUrl,
                orderId: data.orderId,
            });

            // Conversion vers l'interface locale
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

            // Re-throw avec message plus clair
            if (error instanceof TypeError && error.message.includes('fetch')) {
                throw new Error(
                    'Payment Service is unreachable. Please try again later.',
                );
            }

            throw error;
        }
    }

    /**
     * Détecte la méthode de paiement basée sur le numéro de téléphone
     */
    private detectPaymentMethod(phoneNumber: string): string | undefined {
        // Logique de détection basée sur les préfixes camerounais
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

        // Laisser le service payments détecter automatiquement
        return undefined;
    }

    /**
     * Génère les instructions pour l'utilisateur
     */
    private generateInstructions(operator: string, paymentUrl?: string): string {
        if (paymentUrl) {
            return `Cliquez sur le lien pour effectuer le paiement via ${operator}`;
        } else {
            return `Vérifiez votre téléphone pour recevoir la demande de paiement ${operator}`;
        }
    }
}
