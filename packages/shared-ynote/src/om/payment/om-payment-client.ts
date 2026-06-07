import { HttpClient } from '../../common/http-client';
import { SharedHttpResponse } from '@lebonplan/shared-http';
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
    const correlationId =
      options?.correlationId || `OM-SDK-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    // Adapter la config OM vers YNoteConfig
    super({
      apiUrl: config.apiUrl,
      customerKey: config.username,
      customerSecret: config.password,
    } as YNoteConfig, {
      ...options,
      enableLogging: options?.enableLogging ?? true,
      correlationId,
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
      payToken: initResponse.data.data.payToken
    };

    const headers = {
      'Authorization': `Bearer ${this.accessToken}`,
      'X-AUTH-TOKEN': this.omConfig.xAuthToken
    };


    const response = await this.post<OMPaymentResponse>('/omcoreapis/1.0.2/mp/pay', paymentRequest, headers);

    return {
      // payToken = identifiant pour le status check (/paymentstatus/{payToken})
      // txnid = identifiant de transaction retourné dans le webhook Orange (pour matching)
      paymentToken: initResponse.data.data.payToken,
      paymentUrl: '',
      externalPaymentId: response.data.data.txnid,     // txnid pour le webhook matching
      transactionId: response.data.data.txnid,
      status: this.mapOMStatus(response.data.data.status),
      message: response.data.message,
      raw: this.createSnapshot('orange-money.create-payment', response),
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

      // La réponse est enveloppée : { message, data: { status, txnId, confirmtxnstatus?, ... } }
      const data = response.data.data as OMStatusResponse['data'] & {
        confirmtxnstatus?: string | null;
      };

      let status = this.mapOMStatus(data.status);

      // Orange signale parfois le refus de l'utilisateur via `confirmtxnstatus`
      // tout en laissant `status` à PENDING. On le prend en compte pour ne pas
      // laisser un paiement refusé bloqué en "pending".
      if (status === 'pending' && data.confirmtxnstatus) {
        const confirmStatus = this.mapOMStatus(data.confirmtxnstatus);
        if (confirmStatus === 'failed' || confirmStatus === 'success') {
          status = confirmStatus;
        }
      }

      return {
        paymentToken: payToken,
        paymentUrl: '',
        externalPaymentId: data.txnId,
        transactionId: data.txnId,
        status,
        message: response.data.message,
        raw: this.createSnapshot('orange-money.get-payment-status', response),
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
      const tokenResponse = await this.post<OMTokenResponse>('/token', 
        'grant_type=client_credentials', 
        headers
      );


      this.accessToken = tokenResponse.data.access_token;
      this.tokenExpiry = now + (tokenResponse.data.expires_in * 1000);
    } catch (error) {
      throw error;
    }
  }

  private async initializePayment(): Promise<SharedHttpResponse<OMPaymentInitResponse>> {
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
      case 'INITIATED':
      case 'INPROGRESS':
      case 'IN_PROGRESS':
        return 'pending';
      case 'SUCCESSFULL':
      case 'SUCCESS':
      case 'SUCCESSFUL':
      case 'COMPLETED':
        return 'success';
      // Échecs explicites, y compris les refus utilisateur (push USSD décliné,
      // mauvais PIN, annulation, fonds insuffisants, timeout opérateur).
      case 'FAILED':
      case 'FAILURE':
      case 'EXPIRED':
      case 'CANCELLED':
      case 'CANCELED':
      case 'REJECTED':
      case 'DECLINED':
      case 'ABORTED':
      case 'TIMEOUT':
      case 'TIMED_OUT':
      case 'INSUFFICIENT_FUNDS':
      case 'NOT_ENOUGH_FUNDS':
        return 'failed';
      default:
        // Statut inconnu : on reste prudent en 'pending' (le timeout scheduler
        // tranchera), mais on évite de masquer un éventuel échec implicite.
        return 'pending';
    }
  }
}
