import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { v4 as uuidv4 } from 'uuid';

import {
    PaymentService,
    PaymentRequestData,
    PaymentResponse
} from '../../application/ports/payment.service';

@Injectable()
export class MockPaymentService implements PaymentService {
    constructor(private readonly logger: LoggerService) { }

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
        await new Promise(resolve => setTimeout(resolve, 100));

        return response;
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