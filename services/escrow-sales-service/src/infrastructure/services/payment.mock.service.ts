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
import { v4 as uuidv4 } from 'uuid';

import {
    PaymentService,
    PaymentRequestData,
    PaymentResponse,
    SendMoneyToSellerRequest,
    SendMoneyToSellerResponse
} from '../../application/ports/payment.service';

@Injectable()
export class PaymentMockService implements PaymentService {
    constructor(private readonly logger: LoggerService) { }

    // ===== MÉTHODE EXISTANTE (conservée) =====
    async createPaymentRequest(data: PaymentRequestData): Promise<PaymentResponse> {
        this.logger.info('Creating mock payment request', {
            orderId: data.orderId,
            amount: data.amount,
            buyerPhone: data.buyerPhone
        });

        // Simuler différents providers selon le téléphone
        const provider = this.detectProvider(data.buyerPhone);
        const paymentRequestId = `mock_pay_${uuidv4()}`;

        // Mock: Simuler les différents flows
        let paymentUrl: string | undefined;
        let instructions: string;

        switch (provider) {
            case 'orange':
                paymentUrl = undefined;
                instructions = `✅ MOCK: Check your phone for Orange Money USSD. Enter your PIN to complete payment of ${data.amount / 100} FCFA.`;
                break;

            case 'mtn':
                paymentUrl = undefined;
                instructions = `✅ MOCK: Check your phone for MTN Mobile Money USSD. Enter your PIN to complete payment of ${data.amount / 100} FCFA.`;
                break;

            case 'visa':
            case 'mastercard':
                paymentUrl = `https://mock-secure-payment.com/pay/${paymentRequestId}`;
                instructions = '💳 MOCK: Click the link below to complete your secure card payment.';
                break;

            default:
                paymentUrl = `https://mock-payment-gateway.com/pay/${paymentRequestId}`;
                instructions = '🔗 MOCK: Complete payment on secure page';
        }

        const response: PaymentResponse = {
            paymentRequestId,
            paymentUrl,
            provider,
            instructions,
            expiresAt: new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
        };

        this.logger.info('Mock payment request created successfully', {
            paymentRequestId,
            provider,
            hasUrl: !!paymentUrl,
            orderId: data.orderId
        });

        // Simuler délai réseau
        await this.delay(100);

        return response;
    }

    // ===== NOUVELLES MÉTHODES (ajoutées) =====

    async sendMoneyToSeller(request: SendMoneyToSellerRequest): Promise<SendMoneyToSellerResponse> {
        try {
            this.logger.info('Mock: Sending money to seller', {
                escrowId: request.escrowId,
                orderId: request.orderId,
                sellerId: request.sellerId,
                amount: request.amount,
                amountInFCFA: request.amount / 100,
                reason: request.reason
            });

            // Simuler un délai de traitement
            await this.delay(300);

            // Générer un ID de transfert
            const transferId = `transfer_${uuidv4().substring(0, 8)}`;

            // Simuler des frais de transfert (1% du montant)
            const fee = Math.floor(request.amount * 0.01);
            const netAmount = request.amount - fee;

            // Simuler une date d'arrivée estimée (1-2 jours ouvrables)
            const estimatedArrival = new Date();
            const businessDays = Math.floor(Math.random() * 2) + 1;
            estimatedArrival.setDate(estimatedArrival.getDate() + businessDays);

            const response: SendMoneyToSellerResponse = {
                transferId,
                escrowId: request.escrowId,
                sellerId: request.sellerId,
                amount: netAmount,
                amountInFCFA: netAmount / 100,
                status: 'TRANSFER_INITIATED',
                estimatedArrival,
                fee,
                message: `✅ MOCK: Transfer of ${netAmount / 100} FCFA initiated to seller ${request.sellerId}. Fee: ${fee / 100} FCFA. Expected arrival: ${estimatedArrival.toLocaleDateString()}.`
            };

            this.logger.info('Mock: Money transfer to seller initiated', {
                transferId,
                escrowId: request.escrowId,
                sellerId: request.sellerId,
                netAmount,
                netAmountInFCFA: netAmount / 100,
                fee,
                feeInFCFA: fee / 100,
                estimatedArrival: estimatedArrival.toISOString()
            });

            // Simuler différents statuts selon l'ID du vendeur (pour les tests)
            if (request.sellerId.includes('error')) {
                response.status = 'TRANSFER_FAILED';
                response.message = `❌ MOCK: Transfer failed - Invalid seller account for ${request.sellerId}`;
            } else if (request.sellerId.includes('pending')) {
                response.status = 'TRANSFER_PENDING';
                response.message = `⏳ MOCK: Transfer pending verification for ${request.sellerId}`;
            }

            return response;

        } catch (error) {
            this.logger.error('Mock: Failed to send money to seller', error as Error, {
                escrowId: request.escrowId,
                sellerId: request.sellerId,
                amount: request.amount
            });
            throw new Error(`Mock Payment Service Error: ${error.message}`);
        }
    }

    async getPaymentStatus(paymentRequestId: string): Promise<any> {
        try {
            this.logger.debug('Mock: Getting payment status', { paymentRequestId });

            await this.delay(100);

            // Simuler différents statuts selon l'ID
            const statuses = ['PAYMENT_REQUESTED', 'PAYMENT_CONFIRMED', 'PAYMENT_FAILED', 'PAYMENT_EXPIRED'];
            const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

            const status = {
                paymentRequestId,
                status: randomStatus,
                amount: 15000000, // 150,000 FCFA pour test
                provider: 'orange',
                createdAt: new Date(Date.now() - 10 * 60 * 1000), // -10 minutes
                lastUpdated: new Date(),
                metadata: {
                    transactionId: randomStatus === 'PAYMENT_CONFIRMED' ? `txn_${Date.now()}` : null,
                    failureReason: randomStatus === 'PAYMENT_FAILED' ? 'Insufficient funds' : null
                }
            };

            this.logger.debug('Mock: Payment status retrieved', {
                paymentRequestId,
                status: randomStatus
            });

            return status;

        } catch (error) {
            this.logger.error('Mock: Failed to get payment status', error as Error, { paymentRequestId });
            throw new Error(`Mock Payment Service Error: ${error.message}`);
        }
    }

    async getSellerTransferStatus(transferId: string): Promise<any> {
        try {
            this.logger.debug('Mock: Getting seller transfer status', { transferId });

            await this.delay(100);

            // Simuler différents statuts selon l'ID
            const statuses = ['TRANSFER_INITIATED', 'TRANSFER_PROCESSING', 'TRANSFER_COMPLETED', 'TRANSFER_FAILED'];
            const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

            const status = {
                transferId,
                status: randomStatus,
                amount: 14850000, // Après frais
                fee: 150000, // 1% de frais
                sellerId: 'seller-123',
                initiatedAt: new Date(Date.now() - 30 * 60 * 1000), // -30 minutes
                completedAt: randomStatus === 'TRANSFER_COMPLETED' ? new Date() : null,
                estimatedArrival: new Date(Date.now() + 24 * 60 * 60 * 1000), // +1 jour
                metadata: {
                    bankAccount: randomStatus === 'TRANSFER_COMPLETED' ? '**** 1234' : null,
                    failureReason: randomStatus === 'TRANSFER_FAILED' ? 'Invalid account details' : null
                }
            };

            this.logger.debug('Mock: Seller transfer status retrieved', {
                transferId,
                status: randomStatus
            });

            return status;

        } catch (error) {
            this.logger.error('Mock: Failed to get seller transfer status', error as Error, { transferId });
            throw new Error(`Mock Payment Service Error: ${error.message}`);
        }
    }

    async isAvailable(): Promise<boolean> {
        this.logger.debug('Mock: Payment service availability check');
        await this.delay(10);
        return true;
    }

    // Méthode utilitaire pour simuler les délais réseau
    private delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    private detectProvider(phone: string): string {
        // Simuler détection du provider selon le numéro camerounais
        if (phone.includes('6') || phone.startsWith('+2376')) {
            return 'orange';
        } else if (phone.includes('5') || phone.startsWith('+2375')) {
            return 'mtn';
        } else if (phone.includes('visa')) {
            return 'visa';
        } else if (phone.includes('master')) {
            return 'mastercard';
        } else {
            return 'orange'; // Défaut Orange
        }
    }
}