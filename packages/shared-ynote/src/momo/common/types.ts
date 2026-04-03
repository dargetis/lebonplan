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

export interface MoMoPaymentRequest {
  amount: number;
  phone_number: string;
  callback_url: string;
  order_reference: string;
  description?: string;
}

export interface MoMoPaymentResponse {
  payment_token: string;
  payment_url: string;
  payment_id?: string;
  transaction_id?: string;
  status: string;
  message?: string;
}

export interface MoMoPayoutRequest {
  amount: number;
  phone_number: string;
  order_reference: string;
  description?: string;
  callback_url?: string;
  recipient_name?: string;
}

export interface MoMoPayoutResponse {
  payout_id: string;
  transaction_id?: string;
  status: string;
  message?: string;
}

export interface MoMoRefundRequest {
  API_MUT: {
    amount: string;
    customersecret: string;
    customerkey: string;
    refund_method: 'MTN_CMR';
    final_customer_phone: string;
    transaction_id: string;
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

export interface MoMoWebhookPayload {
  event_type: string;
  payment_id?: string;
  paymentId?: string;
  transaction_id?: string;
  amount?: number;
  phone_number?: string;
  status: string;
  message?: string;
  timestamp: string;
}
