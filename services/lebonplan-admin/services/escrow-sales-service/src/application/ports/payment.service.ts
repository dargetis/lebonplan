export interface PaymentRequestData {
    orderId: string;
    buyerId: string;
    amount: number; // En centimes FCFA
    buyerEmail: string;
    buyerPhone: string;
    description: string;
    metadata?: any;
}

export interface PaymentResponse {
    paymentRequestId: string;
    paymentUrl?: string; // null si USSD automatique
    provider: string; // 'orange', 'mtn', 'visa', etc.
    instructions: string; // "Check your phone for USSD" ou "Click to pay"
    expiresAt: Date;
}

export interface PaymentService {
    // SEULEMENT pour démarrer le paiement (synchrone)
    createPaymentRequest(data: PaymentRequestData): Promise<PaymentResponse>;
}