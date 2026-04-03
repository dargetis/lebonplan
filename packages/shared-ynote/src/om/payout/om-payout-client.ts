import { HttpClient } from '../../common/http-client';
import { PayoutRequest, PayoutResponse, YNoteClientOptions, YNoteConfig } from '../../common/types';
import {
  OMCashoutConfig,
  OMCashoutRequest,
  OMCashoutResponse,
} from '../common/types';
import { MoMoTokenResponse } from '../../momo/common/types';
import { OMCashoutStatusResponse } from '../common/types';

export class OMPayoutClient extends HttpClient {
  private accessToken: string | null = null;
  private tokenExpiry = 0;
  private readonly payoutConfig: OMCashoutConfig;

  constructor(config: OMCashoutConfig, options?: YNoteClientOptions) {
    const correlationId = Math.random().toString(36).substring(2, 8).toUpperCase();

    super(
      {
        apiUrl: config.apiUrl,
        customerKey: config.customerKey,
        customerSecret: config.customerSecret,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
      } as YNoteConfig,
      {
        ...options,
        enableLogging: options?.enableLogging ?? true,
        correlationId: `OM-CASHOUT-${correlationId}`,
      },
    );

    this.payoutConfig = config;
  }

  async createPayout(request: PayoutRequest): Promise<PayoutResponse> {
    await this.ensureValidToken();

    const payload: OMCashoutRequest = {
      API_MUT: {
        amount: request.amount.toString(),
        customersecret: this.payoutConfig.customerSecret,
        customerkey: this.payoutConfig.customerKey,
        refund_method: this.payoutConfig.refundMethod ?? 'ORANGE_CMR',
        final_customer_phone: request.phoneNumber,
        transaction_id: request.orderId.replace(/\s+/g, ''),
        notifUrl: request.callbackUrl,
        description: request.description,
      },
    };

    const refundTarget = this.resolveRequestTarget(
      this.payoutConfig.apiUrl,
      this.payoutConfig.refundEndpoint,
      '/prod/refund',
    );

    const response = await this.post<OMCashoutResponse>(
      refundTarget.endpoint,
      payload,
      {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      refundTarget.baseUrl,
    );

    return {
      payoutId: response.MessageId || request.orderId,
      externalPayoutId: response.MessageId,
      transactionId: response.MessageId,
      status: this.mapOrangeStatus(response.Status, response.ErrorCode),
      message: response.body || response.ErrorMessage,
    };
  }

  async getPayoutStatus(payoutId: string): Promise<PayoutResponse> {
    await this.ensureValidToken();

    const template = this.payoutConfig.refundStatusPathTemplate ?? '/prod/refund/status/id/{id}';
    const statusTarget = this.resolveRequestTarget(
      this.payoutConfig.apiUrl,
      template.replace('{id}', encodeURIComponent(payoutId)),
      '/prod/refund/status/id/{id}',
    );
    const response = await this.get<OMCashoutStatusResponse>(
      statusTarget.endpoint,
      {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      statusTarget.baseUrl,
    );

    return {
      payoutId,
      externalPayoutId: response.paymentRef,
      transactionId: response.paymentRef,
      status: this.mapOrangeStatus(response.status),
      message: response.message,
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

    this.accessToken = tokenResponse.access_token;
    this.tokenExpiry = now + tokenResponse.expires_in * 1000;
  }

  private mapOrangeStatus(status?: string, errorCode?: number): 'pending' | 'processing' | 'success' | 'failed' {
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
