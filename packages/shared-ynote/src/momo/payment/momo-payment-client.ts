import { HttpClient } from '../../common/http-client';
import { PaymentRequest, PaymentResponse, YNoteConfig, YNoteClientOptions } from '../../common/types';
import { 
  MoMoConfig, 
  MoMoTokenResponse, 
  MoMoWebPaymentRequest, 
  MoMoWebPaymentResponse,
  MoMoStatusRequest,
  MoMoStatusResponse 
} from '../common/types';

export class MoMoPaymentClient extends HttpClient {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private readonly momoConfig: MoMoConfig;

  constructor(config: MoMoConfig, options?: YNoteClientOptions) {
    const correlationId =
      options?.correlationId || `MTN-SDK-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    super({
      apiUrl: config.apiUrl || 'https://omapi.ynote.africa',
      customerKey: config.customerKey,
      customerSecret: config.customerSecret,
    } as YNoteConfig, {
      ...options,
      enableLogging: options?.enableLogging ?? true,
      correlationId,
    });
    
    this.momoConfig = config;
  }


  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    // 1. Générer le token d'accès
    await this.ensureValidToken();
    
    // 2. Créer la demande de paiement avec la vraie structure PayNote
    const momoRequest: MoMoWebPaymentRequest = {
      API_MUT: {
        notifUrl: request.callbackUrl,
        subscriberMsisdn: request.phoneNumber,
        description: request.description || 'Payment',
        amount: request.amount.toString(), // String, pas de décimales
        order_id: request.orderId.replace(/\s+/g, ''), // Pas d'espaces autorisés
        customersecret: this.momoConfig.customerSecret,
        customerkey: this.momoConfig.customerKey,
        PaiementMethod: 'MTN_CMR' // Obligatoire pour MTN Cameroun
      }
    };

    const headers = {
      'Authorization': `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json'
    };

    try {
      const response = await this.post<MoMoWebPaymentResponse>(
        '/prod/webpayment', 
        momoRequest, 
        headers,
        this.momoConfig.apiUrl
      );
      
      return {
        paymentToken: '', // MTN n'a pas de paymentToken
        paymentUrl: '', // MTN n'a pas de paymentUrl
        externalPaymentId: response.data.MessageId, // MessageId pour cohérence webhook
        transactionId: response.data.MessageId, // Utiliser MessageId comme transactionId
        status: this.mapMoMoStatus(response.data.ErrorCode === 200 ? 'SUCCESS' : 'FAILED'),
        message: response.data.body || response.data.ErrorMessage,
        raw: this.createSnapshot('mtn-momo.create-payment', response),
      };
    } catch (error) {
      throw error;
    }
  }

  async getPaymentStatus(paymentId: string): Promise<PaymentResponse> {
    await this.ensureValidToken();

    const statusRequest: MoMoStatusRequest = {
      message_id: paymentId, // MessageId de la réponse payment
      customerkey: this.momoConfig.customerKey,
      customersecret: this.momoConfig.customerSecret
    };

    const headers = {
      'Authorization': `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json'
    };
    
    const response = await this.post<MoMoStatusResponse>(
      '/prod/webpaymentmtn/status', 
      statusRequest, 
      headers,
      this.momoConfig.apiUrl
    );

    return {
      paymentToken: response.data.paytoken || '',
      paymentUrl: '', // MTN n'a pas de paymentUrl
      externalPaymentId: response.data.paymentRef, // paymentRef pour cohérence webhook
      transactionId: response.data.paymentRef,
      status: this.mapMoMoStatus(response.data.status),
      message: response.data.message,
      raw: this.createSnapshot('mtn-momo.get-payment-status', response),
    };
  }

  private async ensureValidToken(): Promise<void> {
    const now = Date.now();
    
    // Si le token existe et n'expire pas dans les 5 prochaines minutes
    if (this.accessToken && this.tokenExpiry > now + 5 * 60 * 1000) {
      return;
    }

    // Générer un nouveau token avec ClientId:ClientSecret selon la doc Y-Note
    if (!this.momoConfig.clientId || !this.momoConfig.clientSecret) {
      throw new Error('MTN MoMo clientId and clientSecret are required for token authentication');
    }
    
    const credentials = `${this.momoConfig.clientId}:${this.momoConfig.clientSecret}`;
    const encodedCredentials = Buffer.from(credentials).toString('base64');
    
    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Basic ${encodedCredentials}`
    };

    const tokenTarget = this.resolveRequestTarget(
      this.momoConfig.apiUrl,
      this.momoConfig.tokenUrl,
      '/oauth2/token',
    );

    try {
      const tokenResponse = await this.post<MoMoTokenResponse>(
        tokenTarget.endpoint,
        'grant_type=client_credentials', 
        headers,
        tokenTarget.baseUrl
      );
      
      
      this.accessToken = tokenResponse.data.access_token;
      this.tokenExpiry = now + (tokenResponse.data.expires_in * 1000);
    } catch (error) {
      throw error;
    }
  }

  private mapMoMoStatus(momoStatus: string): 'pending' | 'processing' | 'success' | 'failed' {
    switch (momoStatus?.toLowerCase()) {
      case 'pending':
      case 'initiated':
      case 'requested':
        return 'pending';
      case 'processing':
      case 'in_progress':
        return 'processing';
      case 'success':
      case 'successful':
      case 'completed':
      case 'approved':
        return 'success';
      case 'failed':
      case 'failure':
      case 'error':
      case 'rejected':
        return 'failed';
      default:
        return 'pending';
    }
  }
}
