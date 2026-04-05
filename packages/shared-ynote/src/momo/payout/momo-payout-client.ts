import { HttpClient } from '../../common/http-client';
import { PayoutRequest, PayoutResponse, YNoteClientOptions, YNoteConfig } from '../../common/types';
import {
  MoMoCashoutConfig,
  MoMoRefundRequest,
  MoMoRefundResponse,
  MoMoCashoutStatusResponse,
  MoMoTokenResponse,
} from '../common/types';

export class MoMoPayoutClient extends HttpClient {
  private accessToken: string | null = null;
  private tokenExpiry = 0;
  private readonly payoutConfig: MoMoCashoutConfig;

  constructor(config: MoMoCashoutConfig, options?: YNoteClientOptions) {
    const correlationId =
      options?.correlationId || `MTN-CASHOUT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    super(
      {
        apiUrl: config.apiUrl || 'https://omapi.ynote.africa',
        customerKey: config.customerKey,
        customerSecret: config.customerSecret,
      } as YNoteConfig,
      {
        ...options,
        enableLogging: options?.enableLogging ?? true,
        correlationId,
      },
    );

    this.payoutConfig = config;
  }

  async createPayout(request: PayoutRequest): Promise<PayoutResponse> {
    await this.ensureValidToken();

    const payload: MoMoRefundRequest = {
      API_MUT: {
        amount: request.amount.toString(),
        customersecret: this.payoutConfig.customerSecret,
        customerkey: this.payoutConfig.customerKey,
        refund_method: this.payoutConfig.refundMethod ?? 'MTN_CMR',
        final_customer_phone: request.phoneNumber,
        transaction_id: request.orderId.replace(/\s+/g, ''),
        transaction_code: request.transactionCode,
        notifUrl: request.callbackUrl,
        description: request.description,
      },
    };

    const refundTarget = this.resolveRequestTarget(
      this.payoutConfig.apiUrl,
      this.payoutConfig.refundEndpoint,
      '/prod/refund',
    );

    const response = await this.post<MoMoRefundResponse>(
      refundTarget.endpoint,
      payload,
      {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      refundTarget.baseUrl,
    );

    return {
      payoutId: response.data.MessageId || request.orderId,
      externalPayoutId: response.data.MessageId,
      transactionId: response.data.MessageId,
      status: this.mapMoMoStatus(response.data.Status, response.data.ErrorCode),
      message: response.data.body || response.data.ErrorMessage,
      raw: this.createSnapshot('mtn-momo.create-payout', response),
    };
  }

  async getPayoutStatus(payoutId: string): Promise<PayoutResponse> {
    await this.ensureValidToken();

    // POST /prod/refund/status/{MessageId} avec body { customerkey, customersecret, refund_method: "MTN_MOMO_CMR" }
    const template = this.payoutConfig.refundStatusPathTemplate ?? '/prod/refund/status/{id}';
    const statusTarget = this.resolveRequestTarget(
      this.payoutConfig.apiUrl,
      template.replace('{id}', encodeURIComponent(payoutId)),
      '/prod/refund/status/{id}',
    );
    const response = await this.post<MoMoCashoutStatusResponse>(
      statusTarget.endpoint,
      {
        customerkey: this.payoutConfig.customerKey,
        customersecret: this.payoutConfig.customerSecret,
        refund_method: 'MTN_MOMO_CMR',
      },
      {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      statusTarget.baseUrl,
    );

    // La réponse MTN cashout a status à la racine : { status: "SUCCESSFUL"|"PENDING"|"FAILED", ... }
    return {
      payoutId,
      externalPayoutId: response.data.MessageId,
      transactionId: response.data.MessageId,
      status: this.mapMoMoStatus(response.data.status, response.data.ErrorCode),
      message: response.data.body || response.data.ErrorMessage,
      raw: this.createSnapshot('mtn-momo.get-payout-status', response),
    };
  }

  private async ensureValidToken(): Promise<void> {
    const now = Date.now();
    if (this.accessToken && this.tokenExpiry > now + 5 * 60 * 1000) {
      return;
    }

    const credentials = `${this.payoutConfig.clientId}:${this.payoutConfig.clientSecret}`;
    const encodedCredentials = Buffer.from(credentials).toString('base64');

    const tokenTarget = this.resolveRequestTarget(
      this.payoutConfig.apiUrl,
      this.payoutConfig.tokenUrl,
      '/oauth2/token',
    );

    const tokenResponse = await this.post<MoMoTokenResponse>(
      tokenTarget.endpoint,
      'grant_type=client_credentials',
      {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${encodedCredentials}`,
      },
      tokenTarget.baseUrl,
    );

    this.accessToken = tokenResponse.data.access_token;
    this.tokenExpiry = now + tokenResponse.data.expires_in * 1000;
  }

  private mapMoMoStatus(status?: string, errorCode?: number): 'pending' | 'processing' | 'success' | 'failed' {
    if (errorCode !== undefined && errorCode !== 200) {
      return 'failed';
    }

    switch (status?.toLowerCase()) {
      case 'processing':
      case 'pending':
      case 'requested':
      case 'initiated':
        return 'processing';
      case 'successful':
      case 'success':
      case 'completed':
      case 'approved':
        return 'success';
      case 'failed':
      case 'rejected':
      case 'error':
        return 'failed';
      default:
        return 'pending';
    }
  }
}
