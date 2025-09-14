/**
 * Orange Money specific types and interfaces - Based on PayNote API Documentation
 */

export interface OMConfig {
  apiUrl: string; // https://api-s1.orange.cm
  username: string;
  password: string;
  xAuthToken: string; // X-AUTH-TOKEN subscription token
  channelUserMsisdn: string; // Merchant phone number
  pin: string; // Orange Money PIN
}

export interface OMTokenResponse {
  access_token: string;
  scope: string;
  token_type: 'Bearer';
  expires_in: number; // 3600 seconds
}

export interface OMPaymentInitRequest {
  // Empty body for initialization
}

export interface OMPaymentInitResponse {
  message: string; // "Payment request successfully initiated"
  data: {
    payToken: string;
  };
}

export interface OMPaymentRequest {
  notifUrl: string;
  channelUserMsisdn: string; // Merchant phone number
  amount: string; // Numeric string, NO DECIMALS
  subscriberMsisdn: string; // Payer's phone number
  pin: string; // Orange Money PIN
  orderId: string;
  description: string;
  payToken: string; // From initialization
}

export interface OMPaymentResponse {
  status: string;
  message: string;
  txnId: string;
  txnMode: string;
}

export interface OMStatusResponse {
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED';
  message: string;
  txnId: string;
  amount: string;
  fees: string;
  balance: string;
}

export interface OMWebhookPayload {
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  txnId: string;
  orderId: string;
  amount: string;
  message: string;
  timestamp: string; // ISO-8601
}