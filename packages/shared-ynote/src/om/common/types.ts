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

export interface OMCashoutConfig {
  apiUrl: string; // https://omapi.ynote.africa
  tokenUrl: string; // https://omapi-token.ynote.africa/oauth2/token
  customerKey: string;
  customerSecret: string;
  clientId: string;
  clientSecret: string;
  refundEndpoint?: string; // configurable because the exact Paynote path may evolve
  refundStatusPathTemplate?: string; // configurable because the exact Paynote path may evolve
  refundMethod?: 'ORANGE_CMR';
}

export interface OMTokenResponse {
  access_token: string;
  scope: string;
  token_type: 'Bearer';
  expires_in: number; // 3600 seconds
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
  message: string;
  data: {
    id: number;
    subscriberMsisdn: string;
    amount: number;
    payToken: string;
    txnmode: string;
    channelUserMsisdn: string;
    status: string;
    txnid: string;
    inittxnmessage: string;
    inittxnstatus: string;
    confirmtxnmessage: string | null;
    confirmtxnstatus: string | null;
    orderId: string;
    notifUrl: string;
    description: string;
    createtime: string;
  };
}

// Réponse enveloppée de GET /omcoreapis/1.0.2/mp/paymentstatus/{payToken}
export interface OMStatusResponse {
  message: string;
  data: {
    status: 'PENDING' | 'SUCCESSFULL' | 'SUCCESS' | 'FAILED' | 'EXPIRED';
    txnId: string;
    amount: string;
    fees: string;
    balance: string;
    message: string;
  };
}

export interface OMCashoutRequest {
  API_MUT: {
    amount: string;
    customersecret: string;
    customerkey: string;
    refund_method: 'ORANGE_CMR';
    final_customer_phone: string;
    transaction_id: string;
    transaction_code: string; // Obligatoire depuis mai 2026 — UUID unique par opération
    notifUrl?: string;
    description?: string;
  };
}

export interface OMCashoutResponse {
  ErrorCode: number;
  ErrorMessage?: string;
  body?: string;
  MessageId?: string;
  Status?: string;
}

// Réponse de POST /prod/refund/status/{MessageId} pour Orange cashout
export interface OMCashoutStatusResponse {
  CreateAt: string;
  parameters: {
    amount: string;
    channel_user_msisdn: string;
    final_customer_name: string;
    final_customer_phone: string;
  };
  result: {
    data: {
      txnid: string;
      status: 'SUCCESSFULL' | 'FAILED' | 'PENDING';
      orderId: string;
      payToken: string;
      subscriberMsisdn: string;
      channelUserMsisdn: string;
      amount: string;
      createtime: string;
    };
    message: string;
  };
}
