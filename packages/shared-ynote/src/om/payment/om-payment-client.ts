import { HttpClient } from '../../common/http-client';
import { PaymentRequest, PaymentResponse, YNoteConfig, YNoteClientOptions } from '../../common/types';
import { 
  OMConfig, 
  OMTokenResponse, 
  OMPaymentInitResponse,
  OMPaymentRequest, 
  OMPaymentResponse,
  OMStatusResponse
} from '../common/types';

export class OMPaymentClient extends HttpClient {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private readonly omConfig: OMConfig;
  
  

  constructor(config: OMConfig, options?: YNoteClientOptions) {
    // Générer correlation ID d'abord
    const correlationId = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Adapter la config OM vers YNoteConfig
    super({
      apiUrl: config.apiUrl,
      customerKey: config.username,
      customerSecret: config.password,
    } as YNoteConfig, {
      ...options,
      enableLogging: options?.enableLogging ?? true,
      correlationId: `OM-SDK-${correlationId}`
    });
    
    this.omConfig = config;
  }

  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    
    // Validation OrderId length (Orange Money limite à 20 caractères)
    if (!request.orderId || request.orderId.length > 20) {
      throw new Error(`OrderId must be between 1 and 20 characters, got: ${request.orderId?.length || 0}`);
    }
    
    try {
      // 1. Générer le token d'accès
      await this.ensureValidToken();

    // 2. Initialiser le paiement pour obtenir payToken
    const initResponse = await this.initializePayment();

    // 3. Effectuer la demande de paiement
    const paymentRequest: OMPaymentRequest = {
      notifUrl: request.callbackUrl,
      channelUserMsisdn: this.omConfig.channelUserMsisdn,
      amount: request.amount.toString(), // Convertir en string, pas de décimales
      subscriberMsisdn: request.phoneNumber,
      pin: this.omConfig.pin,
      orderId: request.orderId,
      description: request.description || 'Payment',
      payToken: initResponse.data.payToken
    };

    const headers = {
      'Authorization': `Bearer ${this.accessToken}`,
      'X-AUTH-TOKEN': this.omConfig.xAuthToken
    };


    const response = await this.post<OMPaymentResponse>('/omcoreapis/1.0.2/mp/pay', paymentRequest, headers);

    return {
      paymentToken: initResponse.data.payToken,
      paymentUrl: '', // Orange Money n'a pas d'URL de redirection
      externalPaymentId: response.data.txnid,
      transactionId: response.data.txnid,
      status: this.mapOMStatus(response.data.status),
      message: response.message
    };
    } catch (error) {
      throw error;
    }
  }

  async getPaymentStatus(payToken: string): Promise<PaymentResponse> {
    try {
      await this.ensureValidToken();

      const headers = {
        'Authorization': `Bearer ${this.accessToken}`,
        'X-AUTH-TOKEN': this.omConfig.xAuthToken
      };

      const response = await this.get<OMStatusResponse>(`/omcoreapis/1.0.2/mp/paymentstatus/${payToken}`, headers);

      return {
        paymentToken: payToken,
        paymentUrl: '',
        externalPaymentId: response.txnId,
        transactionId: response.txnId,
        status: this.mapOMStatus(response.status),
        message: response.message
      };
    } catch (error) {
      throw error;
    }
  }

  private async ensureValidToken(): Promise<void> {
    const now = Date.now();
    
    // Si le token existe et n'expire pas dans les 5 prochaines minutes
    if (this.accessToken && this.tokenExpiry > now + 5 * 60 * 1000) {
      return;
    }

    try {
      // Générer un nouveau token
      const credentials = `${this.omConfig.username}:${this.omConfig.password}`;
      const encodedCredentials = Buffer.from(credentials).toString('base64');

      const headers = {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${encodedCredentials}`
      };


      // Note: request-promise-native attend un objet pour form data
      const tokenResponse = await this.post<OMTokenResponse>('/token', 
        'grant_type=client_credentials', 
        headers
      );


      this.accessToken = tokenResponse.access_token;
      this.tokenExpiry = now + (tokenResponse.expires_in * 1000);
    } catch (error) {
      throw error;
    }
  }

  private async initializePayment(): Promise<OMPaymentInitResponse> {
    try {
      await this.ensureValidToken();

      const headers = {
        'Authorization': `Bearer ${this.accessToken}`,
        'X-AUTH-TOKEN': this.omConfig.xAuthToken
      };
      

      return await this.post<OMPaymentInitResponse>('/omcoreapis/1.0.2/mp/init', {}, headers);
    } catch (error) {
      throw error;
    }
  }

  private mapOMStatus(omStatus: string): 'pending' | 'processing' | 'success' | 'failed' {
    switch (omStatus?.toUpperCase()) {
      case 'PENDING':
        return 'pending';
      case 'SUCCESSFULL':
      case 'SUCCESS':
        return 'success';
      case 'FAILED':
        return 'failed';
      case 'EXPIRED':
        return 'failed';
      default:
        return 'pending';
    }
  }
}