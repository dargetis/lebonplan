import { TransportedResult } from '@lebonplan/shared-http';

// ===== INTERFACES EXISTANTES (conservées) =====
export interface PaymentRequestData {
    orderId: string;
    buyerId: string;
    amount: number; // En centimes FCFA
    buyerEmail: string;
    buyerPhone: string;
    paymentPhone?: string;
    paymentMethod?: 'orange_money' | 'mtn_momo';
    /** Montant (centimes) à prélever sur le solde wallet de l'acheteur. */
    walletAmountToApplyInCents?: number;
    description: string;
    metadata?: any;
}

export interface PaymentResponse {
    paymentRequestId: string;
    paymentUrl?: string; // null si USSD automatique
    provider: string; // 'orange', 'mtn', 'visa', 'wallet', etc.
    instructions: string; // "Check your phone for USSD" ou "Click to pay"
    expiresAt: Date;
    /** True si la commande est intégralement réglée par le solde wallet (pas de Mobile Money). */
    walletOnly?: boolean;
    /** Montant (centimes) effectivement prélevé sur le wallet. */
    walletAmountAppliedInCents?: number;
    /** Reste (centimes) à régler via Mobile Money. */
    remainingAmountInCents?: number;
}

export type PaymentRequestTransportResult = TransportedResult<PaymentResponse>;

// ===== NOUVELLES INTERFACES (ajoutées) =====
export interface SendMoneyToSellerRequest {
    escrowId: string;
    orderId: string;
    sellerId: string;
    amount: number; // En centimes FCFA
    reason: string;
    metadata?: any;
}

export interface SendMoneyToSellerResponse {
    transferId: string;
    escrowId: string;
    sellerId: string;
    amount: number;
    amountInFCFA: number;
    status: string;
    estimatedArrival?: Date;
    fee?: number;
    message: string;
}

// ===== INTERFACE SERVICE ÉTENDUE =====
export interface PaymentService {
    /**
     * Créer une demande de paiement pour un acheteur.
     * The returned structure keeps the upstream trace intact so escrow can
     * relay provider status, headers and body to the frontend.
     */
    createPaymentRequest(data: PaymentRequestData): Promise<PaymentRequestTransportResult>;

    /**
     * Envoyer de l'argent à un vendeur (NOUVEAU - libération escrow)
     */
    sendMoneyToSeller(request: SendMoneyToSellerRequest): Promise<SendMoneyToSellerResponse>;

    /**
     * Vérifier le statut d'un transfert vendeur (NOUVEAU)
     */
    getSellerTransferStatus(transferId: string): Promise<any>;

    /**
     * Vérifier la disponibilité du service (NOUVEAU)
     */
    isAvailable(): Promise<boolean>;
}
