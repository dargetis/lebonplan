/**
 * MTN MoMo specific types and interfaces
 */

export interface MoMoConfig {
  apiUrl: string; // https://omapi.ynote.africa
  tokenUrl: string; // https://omapi-token.ynote.africa/oauth2/token
  customerKey: string; // Pour les requêtes de paiement
  customerSecret: string; // Pour les requêtes de paiement
  clientId: string; // Pour l'authentification du token
  clientSecret: string; // Pour l'authentification du token
}

export interface MoMoCashoutConfig extends MoMoConfig {
  refundEndpoint?: string; // default: /prod/refund
  refundStatusPathTemplate?: string; // default: /prod/refund/status/id/{id}
  refundMethod?: 'MTN_CMR';
}

export interface MoMoRefundRequest {
  API_MUT: {
    amount: string;
    customersecret: string;
    customerkey: string;
    refund_method: 'MTN_CMR';
    final_customer_phone: string;
    transaction_id: string;
    transaction_code: string; // Obligatoire depuis mai 2026 — UUID unique par opération
    notifUrl?: string;
    description?: string;
  };
}

export interface MoMoRefundResponse {
  ErrorCode: number;
  ErrorMessage?: string;
  body?: string;
  MessageId?: string;
  Status?: string;
}

// Réponse de POST /prod/refund/status/{MessageId} pour MTN cashout
export interface MoMoCashoutStatusResponse {
  ErrorCode: number;
  ErrorMessage?: string;
  body?: string;
  MessageId?: string;
  CreateAt?: string;
  status?: 'SUCCESSFUL' | 'PENDING' | 'FAILED';
  parameters?: {
    amount: string;
    currency: string;
    final_customer_name: string;
    final_customer_phone: string;
    notifUrl: string;
    operation: string;
    referenceId: string;
  };
}

// Types pour les vraies APIs PayNote MTN
export interface MoMoTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export interface MoMoWebPaymentRequest {
  API_MUT: {
    notifUrl: string;
    subscriberMsisdn: string;
    description: string;
    amount: string; // String obligatoire selon PayNote
    order_id: string; // Pas d'espaces autorisés
    customersecret: string;
    customerkey: string;
    PaiementMethod: 'MTN_CMR';
  };
}

export interface MoMoWebPaymentResponse {
  ErrorCode: number;
  body: string;
  ErrorMessage: string;
  parameters: {
    operation: string;
    currency: string;
    amount: string;
    subscriberMsisdn: string;
    order_id: string;
    notifUrl: string;
  };
  CreateAt: string;
  MessageId: string;
}

export interface MoMoStatusRequest {
  customerkey: string;
  customersecret: string;
  message_id: string; // MessageId de la réponse payment
}

export interface MoMoStatusResponse {
  updateDate: string;
  currency: string;
  operation: string;
  notifurl: string;
  paytoken: string;
  status: string;
  paymentRef: string;
  message: string;
}

