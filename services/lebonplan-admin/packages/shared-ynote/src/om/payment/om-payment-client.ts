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
  private readonly correlationId: string;
  
  // Surcharge des méthodes HTTP pour ajouter le logging
  async post<T = any>(endpoint: string, payload: any, headers: Record<string, string> = {}): Promise<T> {
    const startTime = Date.now();
    const fullUrl = `${(this as any).config.apiUrl}${endpoint}`;
    
    console.log(`(D) [OM-SDK-${this.correlationId}] HTTP POST`, {
      url: fullUrl,
      endpoint,
      headers: this.maskSensitiveHeaders(headers),
      payload: this.maskSensitivePayload(payload)
    });
    
    try {
      const response = await super.post<T>(endpoint, payload, headers);
      
      console.log(`(D) [OM-SDK-${this.correlationId}] HTTP POST response`, {
        url: fullUrl,
        duration: Date.now() - startTime + 'ms',
        response: this.maskSensitiveResponse(response)
      });
      
      return response;
    } catch (error) {
      console.error(`(D) [OM-SDK-${this.correlationId}] HTTP POST error`, {
        url: fullUrl,
        duration: Date.now() - startTime + 'ms',
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          statusCode: (error as any).statusCode,
          response: (error as any).response?.body
        } : error
      });
      throw error;
    }
  }
  
  async get<T = any>(endpoint: string, headers: Record<string, string> = {}): Promise<T> {
    const startTime = Date.now();
    const fullUrl = `${(this as any).config.apiUrl}${endpoint}`;
    
    console.log(`(D) [OM-SDK-${this.correlationId}] HTTP GET`, {
      url: fullUrl,
      endpoint,
      headers: this.maskSensitiveHeaders(headers)
    });
    
    try {
      const response = await super.get<T>(endpoint, headers);
      
      console.log(`(D) [OM-SDK-${this.correlationId}] HTTP GET response`, {
        url: fullUrl,
        duration: Date.now() - startTime + 'ms',
        response: this.maskSensitiveResponse(response)
      });
      
      return response;
    } catch (error) {
      console.error(`(D) [OM-SDK-${this.correlationId}] HTTP GET error`, {
        url: fullUrl,
        duration: Date.now() - startTime + 'ms',
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          statusCode: (error as any).statusCode,
          response: (error as any).response?.body
        } : error
      });
      throw error;
    }
  }

  constructor(config: OMConfig, options?: YNoteClientOptions) {
    // Adapter la config OM vers YNoteConfig
    super({
      apiUrl: config.apiUrl,
      customerKey: config.username,
      customerSecret: config.password,
    } as YNoteConfig, options);
    
    this.omConfig = config;
    this.correlationId = this.generateCorrelationId();
    
    console.log(`(D) [OM-SDK-${this.correlationId}] OMPaymentClient initialized`, {
      apiUrl: config.apiUrl,
      username: config.username ? '***masked***' : 'undefined',
      channelUserMsisdn: config.channelUserMsisdn,
      pin: config.pin ? '***masked***' : 'undefined',
      xAuthToken: config.xAuthToken ? '***masked***' : 'undefined',
      timeout: options?.timeout || 30000,
      retries: options?.retries || 3
    });
  }

  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    const startTime = Date.now();
    console.log(`(D) [OM-SDK-${this.correlationId}] createPayment started`, {
      orderId: request.orderId,
      amount: request.amount,
      phoneNumber: request.phoneNumber,
      callbackUrl: request.callbackUrl,
      description: request.description
    });
    
    try {
      // Validation OrderId length (Orange Money limite à 20 caractères)
      if (!request.orderId || request.orderId.length > 20) {
        throw new Error(`OrderId must be between 1 and 20 characters, got: ${request.orderId?.length || 0}`);
      }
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

    console.log(`(D) [OM-SDK-${this.correlationId}] payment request`, {
      endpoint: '/omcoreapis/1.0.2/mp/pay',
      headers: {
        'Authorization': this.accessToken ? 'Bearer ***masked***' : undefined,
        'X-AUTH-TOKEN': this.omConfig.xAuthToken ? '***masked***' : undefined
      },
      body: {
        ...paymentRequest,
        pin: paymentRequest.pin ? '***masked***' : undefined,
        payToken: paymentRequest.payToken ? '***masked***' : undefined
      }
    });

    const response = await this.post<OMPaymentResponse>('/omcoreapis/1.0.2/mp/pay', paymentRequest, headers);
    
    console.log(`(D) [OM-SDK-${this.correlationId}] payment response`, {
      message: response.message,
      txnId: response.txnId,
      status: response.status,
      mappedStatus: this.mapOMStatus(response.status)
    });

    const result = {
      paymentToken: initResponse.data.payToken,
      paymentUrl: '', // Orange Money n'a pas d'URL de redirection
      externalPaymentId: response.txnId,
      transactionId: response.txnId,
      status: this.mapOMStatus(response.status),
      message: response.message
    };
    
    console.log(`(D) [OM-SDK-${this.correlationId}] createPayment completed`, {
      duration: Date.now() - startTime + 'ms',
      result: {
        ...result,
        paymentToken: result.paymentToken ? '***masked***' : undefined
      }
    });
    
    return result;
    } catch (error) {
      console.error(`(D) [OM-SDK-${this.correlationId}] createPayment failed`, {
        duration: Date.now() - startTime + 'ms',
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          stack: error.stack
        } : error
      });
      throw error;
    }
  }

  async getPaymentStatus(payToken: string): Promise<PaymentResponse> {
    const startTime = Date.now();
    console.log(`(D) [OM-SDK-${this.correlationId}] getPaymentStatus started`, {
      payToken: payToken ? '***masked***' : undefined
    });
    
    try {
      await this.ensureValidToken();

      const headers = {
        'Authorization': `Bearer ${this.accessToken}`,
        'X-AUTH-TOKEN': this.omConfig.xAuthToken
      };

      const response = await this.get<OMStatusResponse>(`/omcoreapis/1.0.2/mp/paymentstatus/${payToken}`, headers);

      const result = {
        paymentToken: payToken,
        paymentUrl: '',
        externalPaymentId: response.txnId,
        transactionId: response.txnId,
        status: this.mapOMStatus(response.status),
        message: response.message
      };
      
      console.log(`(D) [OM-SDK-${this.correlationId}] getPaymentStatus completed`, {
        duration: Date.now() - startTime + 'ms',
        status: response.status,
        mappedStatus: this.mapOMStatus(response.status),
        txnId: response.txnId
      });
      
      return result;
    } catch (error) {
      console.error(`(D) [OM-SDK-${this.correlationId}] getPaymentStatus failed`, {
        duration: Date.now() - startTime + 'ms',
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          stack: error.stack
        } : error
      });
      throw error;
    }
  }

  private async ensureValidToken(): Promise<void> {
    const now = Date.now();
    const startTime = now;
    
    // Si le token existe et n'expire pas dans les 5 prochaines minutes
    if (this.accessToken && this.tokenExpiry > now + 5 * 60 * 1000) {
      console.log(`(D) [OM-SDK-${this.correlationId}] ensureValidToken - using cached token`, {
        expiresIn: Math.floor((this.tokenExpiry - now) / 1000) + 's'
      });
      return;
    }

    console.log(`(D) [OM-SDK-${this.correlationId}] ensureValidToken - requesting new token`, {
      reason: !this.accessToken ? 'no_token' : 'token_expired'
    });

    try {
      // Générer un nouveau token
      const credentials = `${this.omConfig.username}:${this.omConfig.password}`;
      const encodedCredentials = Buffer.from(credentials).toString('base64');

      const headers = {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${encodedCredentials}`
      };

      console.log(`(D) [OM-SDK-${this.correlationId}] token request`, {
        endpoint: '/token',
        headers: {
          'Content-Type': headers['Content-Type'],
          'Authorization': 'Basic ***masked***'
        },
        body: 'grant_type=client_credentials'
      });

      // Note: request-promise-native attend un objet pour form data
      const tokenResponse = await this.post<OMTokenResponse>('/token', 
        'grant_type=client_credentials', 
        headers
      );

      console.log(`(D) [OM-SDK-${this.correlationId}] token response`, {
        duration: Date.now() - startTime + 'ms',
        token_type: tokenResponse.token_type,
        expires_in: tokenResponse.expires_in,
        access_token: tokenResponse.access_token ? '***masked***' : undefined
      });

      this.accessToken = tokenResponse.access_token;
      this.tokenExpiry = now + (tokenResponse.expires_in * 1000);
    } catch (error) {
      console.error(`(D) [OM-SDK-${this.correlationId}] ensureValidToken failed`, {
        duration: Date.now() - startTime + 'ms',
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          stack: error.stack
        } : error
      });
      throw error;
    }
  }

  private async initializePayment(): Promise<OMPaymentInitResponse> {
    const startTime = Date.now();
    console.log(`(D) [OM-SDK-${this.correlationId}] initializePayment started`);
    
    try {
      await this.ensureValidToken();

      const headers = {
        'Authorization': `Bearer ${this.accessToken}`,
        'X-AUTH-TOKEN': this.omConfig.xAuthToken
      };
      
      console.log(`(D) [OM-SDK-${this.correlationId}] init request`, {
        endpoint: '/omcoreapis/1.0.2/mp/init',
        headers: {
          'Authorization': this.accessToken ? 'Bearer ***masked***' : undefined,
          'X-AUTH-TOKEN': this.omConfig.xAuthToken ? '***masked***' : undefined
        },
        body: {}
      });

      const response = await this.post<OMPaymentInitResponse>('/omcoreapis/1.0.2/mp/init', {}, headers);
      
      console.log(`(D) [OM-SDK-${this.correlationId}] init response`, {
        duration: Date.now() - startTime + 'ms',
        message: response.message,
        payToken: response.data.payToken ? '***masked***' : undefined
      });
      
      return response;
    } catch (error) {
      console.error(`(D) [OM-SDK-${this.correlationId}] initializePayment failed`, {
        duration: Date.now() - startTime + 'ms',
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          stack: error.stack
        } : error
      });
      throw error;
    }
  }

  private generateCorrelationId(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  
  private maskSensitiveHeaders(headers: Record<string, string>): Record<string, string> {
    const masked = { ...headers };
    if (masked.Authorization) {
      masked.Authorization = masked.Authorization.startsWith('Basic') ? 'Basic ***masked***' : 'Bearer ***masked***';
    }
    if (masked['X-AUTH-TOKEN']) {
      masked['X-AUTH-TOKEN'] = '***masked***';
    }
    return masked;
  }
  
  private maskSensitivePayload(payload: any): any {
    if (typeof payload === 'string') {
      return payload;
    }
    
    if (payload && typeof payload === 'object') {
      const masked = { ...payload };
      if (masked.pin) {
        masked.pin = '***masked***';
      }
      if (masked.payToken) {
        masked.payToken = '***masked***';
      }
      return masked;
    }
    
    return payload;
  }
  
  private maskSensitiveResponse(response: any): any {
    if (response && typeof response === 'object') {
      const masked = { ...response };
      if (masked.access_token) {
        masked.access_token = '***masked***';
      }
      if (masked.payToken) {
        masked.payToken = '***masked***';
      }
      if (masked.data?.payToken) {
        masked.data = { ...masked.data, payToken: '***masked***' };
      }
      return masked;
    }
    
    return response;
  }

  private mapOMStatus(omStatus: string): 'pending' | 'processing' | 'success' | 'failed' {
    const mappedStatus = (() => {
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
    })();
    
    console.log(`(D) [OM-SDK-${this.correlationId}] mapOMStatus`, {
      originalStatus: omStatus,
      mappedStatus
    });
    
    return mappedStatus;
  }
}