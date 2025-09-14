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
}

export interface MoMoPayoutResponse {
  payout_id: string;
  transaction_id?: string;
  status: string;
  message?: string;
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
  paymentToken?: string;
  paymentUrl?: string;
  paymentId: string;
  transactionId?: string;
  status: string;
  message?: string;
  description?: string;
}

export interface MoMoStatusRequest {
  order_id: string;
  customerkey: string;
  customersecret: string;
}

export interface MoMoStatusResponse {
  paymentToken?: string;
  paymentUrl?: string;
  paymentId: string;
  transactionId?: string;
  status: string;
  message?: string;
  description?: string;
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