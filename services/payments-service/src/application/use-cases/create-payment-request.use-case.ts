import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { PaymentRepository } from '../../repositories/payment.repository';
import { ServiceStatusService } from '../services/service-status.service';
import { PhoneOperatorService } from '../services/phone-operator.service';
import { ConfigHierarchyService } from '../services/config-hierarchy.service';
import { CreatePaymentRequestDto, PaymentRequestResponseDto } from '../dto/payment-request.dto';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { ConfigService } from '@nestjs/config';
import { OMPaymentClient, MoMoPaymentClient, PaymentResponse, YNoteException } from '@lebonplan/shared-ynote';
import * as crypto from 'crypto';

export interface CreatePaymentRequestInput {
  userId: string;
  orderId: string;
  amount: number;
  phoneNumber: string;
  paymentMethod?: PaymentMethod;
}

@Injectable()
export class CreatePaymentRequestUseCase {
  private omClient: OMPaymentClient | null = null;
  private momoClient: MoMoPaymentClient | null = null;

  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly serviceStatusService: ServiceStatusService,
    private readonly phoneOperatorService: PhoneOperatorService,
    private readonly configHierarchy: ConfigHierarchyService,
    private readonly logger: LoggerService,
    private readonly configService: ConfigService
  ) { }

  async execute(input: CreatePaymentRequestInput, requestLogger?: LoggerService): Promise<PaymentRequestResponseDto> {
    const logger = requestLogger || this.logger;
    const startTime = Date.now();

    logger.logUseCaseStart('CreatePaymentRequestUseCase', {
      orderId: input.orderId,
      amount: input.amount,
      phoneNumber: input.phoneNumber,
      userId: input.userId
    });

    try {


      // 1. Détermination de l'opérateur (US-001)
      const operatorDetection = input.paymentMethod
        ? {
          operator: input.paymentMethod,
          confidence: 1.0,
          isSupported: true,
          isValid: true,
          normalizedPhone: this.phoneOperatorService.normalizePhoneNumber(input.phoneNumber)
        }
        : this.phoneOperatorService.detectOperator(input.phoneNumber);

      if (!operatorDetection.isValid) {
        throw new HttpException(
          'Invalid Cameroonian phone number format',
          HttpStatus.BAD_REQUEST
        );
      }

      // 2. Validation du statut du service avant création (US-003)
      const providerKey = this.getProviderKey(operatorDetection.operator);
      await this.serviceStatusService.validatePaymentRequest(providerKey);

      // 3. Upsert métier sur orderId uniquement pour les paiements retryables
      const existingPayment = await this.paymentRepository.findByOrderId(input.orderId);
      const canRetryExistingPayment =
        existingPayment?.status === 'failed' || existingPayment?.status === 'cancelled';

      if (existingPayment && !canRetryExistingPayment) {
        throw new HttpException(
          `Payment request cannot be replaced while status is ${existingPayment.status}`,
          HttpStatus.CONFLICT,
        );
      }

      // 4. Générer une référence de paiement unique (6-16 chars alphanumériques)
      const reference = this.generatePaymentReference();

      // 5. Créer ou mettre à jour l'entrée en base de données
      const payment = canRetryExistingPayment && existingPayment
        ? await this.paymentRepository.update(existingPayment.id, {
            reference,
            userId: input.userId,
            amount: input.amount,
            currency: 'XAF',
            phoneNumber: operatorDetection.normalizedPhone,
            paymentMethod: operatorDetection.operator,
            attemptCount: existingPayment.attemptCount + 1,
            externalPaymentId: null,
            status: 'pending',
          })
        : await this.paymentRepository.create({
            reference,
            orderId: input.orderId,
            userId: input.userId,
            amount: input.amount,
            currency: 'XAF',
            phoneNumber: operatorDetection.normalizedPhone,
            paymentMethod: operatorDetection.operator,
            attemptCount: 1,
            status: 'pending',
          });

      // 6. Intégration avec l'API Y-Note selon l'opérateur (US-004, US-005) via SDK - Convertir vers prix normal
      const callbackUrl = this.buildSecureCallbackUrl(payment, operatorDetection.operator);

      logger.info('AVANT APPEL SDK', {
        orderId: input.orderId,
        operator: operatorDetection.operator,
        amount: Math.round(input.amount / 100),
        phoneNumber: operatorDetection.normalizedPhone,
        paymentId: payment.id,
        attemptCount: payment.attemptCount,
        reusedPayment: canRetryExistingPayment,
      });

      const ynoteResponse = await this.createPaymentViaSdk({
        amount: Math.round(input.amount / 100), // Convertir centimes vers XAF avec arrondi
        phoneNumber: operatorDetection.normalizedPhone,
        callbackUrl,
        orderId: reference // Utiliser la référence courte pour les APIs externes
      }, operatorDetection.operator);

      // DEBUG: Log du SDK response pour vérifier external_payment_id
      logger.info('Y-Note SDK Response', {
        orderId: input.orderId,
        paymentToken: ynoteResponse.paymentToken,
        externalPaymentId: ynoteResponse.externalPaymentId,
        transactionId: ynoteResponse.transactionId,
        hasExternalPaymentId: !!ynoteResponse.externalPaymentId,
        status: ynoteResponse.status
      });

      // 7. Mettre à jour avec l'ID externe Y-Note
      await this.paymentRepository.updateStatus(
        payment.id,
        'processing',
        ynoteResponse.externalPaymentId
      );

      // 8. Calculer la date d'expiration (15 minutes par défaut)
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      const response = {
        paymentId: payment.id,
        paymentUrl: ynoteResponse.paymentUrl,
        operator: operatorDetection.operator,
        expiresAt: expiresAt.toISOString()
      };

      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreatePaymentRequestUseCase', true, duration, response);

      return response;

    } catch (error) {
      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreatePaymentRequestUseCase', false, duration);

      // Debug logging pour comprendre l'erreur
      logger.error('DEBUG - Error details', new Error('Debug wrapper'), {
        errorType: typeof error,
        errorConstructor: error?.constructor?.name,
        errorMessage: error?.message,
        errorString: String(error),
        errorStack: error?.stack,
        errorKeys: Object.keys(error || {}),
        orderId: input.orderId
      });

      logger.error('Payment request creation failed',
        error instanceof Error ? error : new Error(String(error)),
        {
          orderId: input.orderId,
          amount: input.amount,
          phoneNumber: input.phoneNumber
        }
      );

      // Re-throw HttpExceptions as-is
      if (error instanceof HttpException) {
        throw error;
      }

      // Gérer les erreurs Y-Note et propager les messages métier explicites
      if (error instanceof YNoteException) {
        const ynoteError = error.error;
        const businessMessage = this.extractBusinessMessage(ynoteError);
        const httpStatus = this.mapYNoteStatusToHttpStatus(ynoteError.statusCode);

        logger.warn('Y-Note business error detected', {
          ynoteCode: ynoteError.code,
          ynoteMessage: ynoteError.message,
          businessMessage,
          httpStatus,
          orderId: input.orderId
        });

        throw new HttpException(
          businessMessage,
          httpStatus
        );
      }

      // Pour les autres erreurs, utiliser un message générique
      throw new HttpException(
        'Failed to create payment request',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  private getProviderKey(paymentMethod: PaymentMethod): 'orange_payment' | 'orange_cashout' | 'mtn_payment' | 'mtn_cashout' {
    switch (paymentMethod) {
      case PaymentMethod.ORANGE_MONEY:
        return 'orange_payment';
      case PaymentMethod.MTN_MOMO:
        return 'mtn_payment';
      default:
        throw new HttpException('Unsupported payment method', HttpStatus.BAD_REQUEST);
    }
  }

  private async createPaymentViaSdk(
    request: { amount: number; phoneNumber: string; callbackUrl: string; orderId: string },
    operator: PaymentMethod
  ): Promise<PaymentResponse> {
    switch (operator) {
      case PaymentMethod.ORANGE_MONEY:
        {
          await this.ensureOMClientInitialized();
          const omResponse = await this.omClient!.createPayment({
            ...request,
            description: `LeBonPlan - Commande ${request.orderId}`
          });
          return omResponse;
        }

      case PaymentMethod.MTN_MOMO:
        {
          await this.ensureMoMoClientInitialized();
          const momoResponse = await this.momoClient!.createPayment({
            ...request,
            description: `LeBonPlan - Commande ${request.orderId}`
          });
          return momoResponse;
        }

      default:
        throw new HttpException('Unsupported payment operator', HttpStatus.BAD_REQUEST);
    }
  }

  private buildSecureCallbackUrl(payment: any, operator: PaymentMethod): string {
    const serviceBaseUrl = (this.configService.get<string>('SERVICE_BASE_URL') || 'https://api.lebonplan.cm').replace(/\/+$/, '');
    const serviceUrlPrefix = (this.configService.get<string>('SERVICE_URL_PREFIX') || '/v1/payments-service').replace(/^\/+|\/+$/g, '');
    const baseUrl = serviceUrlPrefix ? `${serviceBaseUrl}/${serviceUrlPrefix}` : serviceBaseUrl;

    // Générer token de sécurité crypté
    const webhookSecret = this.configService.get<string>('WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new HttpException('WEBHOOK_SECRET environment variable is required', HttpStatus.INTERNAL_SERVER_ERROR);
    }
    const tokenData = `${payment.createdAt.toISOString()}:${payment.reference}:${payment.paymentMethod}`;
    const securityToken = crypto
      .createHmac('sha256', webhookSecret)
      .update(tokenData)
      .digest('hex');

    switch (operator) {
      case PaymentMethod.ORANGE_MONEY:
        return `${baseUrl}/webhooks/orange/payment/${payment.reference}?token=${securityToken}`;
      case PaymentMethod.MTN_MOMO:
        return `${baseUrl}/webhooks/ynote/mtn/payment/${payment.reference}?token=${securityToken}`;
      default:
        throw new HttpException('Unsupported payment operator for callback', HttpStatus.BAD_REQUEST);
    }
  }

  private async ensureOMClientInitialized(): Promise<void> {
    if (this.omClient) {
      return;
    }

    try {
      const config = await this.getOMConfig();

      this.omClient = new OMPaymentClient({
        apiUrl: config.apiUrl,
        username: config.customerKey,
        password: config.customerSecret,
        xAuthToken: config.xAuthToken || '',
        channelUserMsisdn: config.channelUserMsisdn || '',
        pin: config.pin || ''
      }, {
        timeout: 30000,
        retries: 3,
        retryDelay: 1000
      });

      this.logger.debug('OM Payment Client initialized', {
        provider: 'orange_money',
        apiUrl: config.apiUrl
      });

    } catch (error) {
      this.logger.error('Failed to initialize OM Payment Client',
        error instanceof Error ? error : new Error(String(error))
      );

      throw new HttpException(
        'Orange Money service configuration error',
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }
  }

  private async ensureMoMoClientInitialized(): Promise<void> {
    if (this.momoClient) {
      return;
    }

    try {
      const config = await this.getMoMoConfig();

      this.momoClient = new MoMoPaymentClient({
        apiUrl: config.apiUrl,
        tokenUrl: config.tokenUrl,
        customerKey: config.customerKey,
        customerSecret: config.customerSecret,
        clientId: config.clientId,
        clientSecret: config.clientSecret
      }, {
        timeout: 30000,
        retries: 3,
        retryDelay: 1000
      });

      this.logger.debug('MoMo Payment Client initialized', {
        provider: 'mtn_momo',
        apiUrl: config.apiUrl
      });

    } catch (error) {
      this.logger.error('Failed to initialize MoMo Payment Client',
        error instanceof Error ? error : new Error(String(error))
      );

      throw new HttpException(
        'MTN MoMo service configuration error',
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }
  }

  private async getOMConfig(): Promise<{
    apiUrl: string;
    customerKey: string;
    customerSecret: string;
    xAuthToken?: string;
    channelUserMsisdn?: string;
    pin?: string;
    clientId?: string;
    clientSecret?: string;
  }> {
    const apiUrl = await this.configHierarchy.get<string>('YNOTE_ORANGE_DIRECT_API_URL');
    const customerKey = await this.configHierarchy.get<string>('YNOTE_ORANGE_CUSTOMER_KEY');
    const customerSecret = await this.configHierarchy.get<string>('YNOTE_ORANGE_CUSTOMER_SECRET');
    const xAuthToken = await this.configHierarchy.get<string>('YNOTE_ORANGE_DIRECT_X_AUTH_TOKEN');
    const channelUserMsisdn = await this.configHierarchy.get<string>('YNOTE_ORANGE_DIRECT_CHANNEL_USER_MSISDN');
    const pin = await this.configHierarchy.get<string>('YNOTE_ORANGE_DIRECT_PIN');
    const clientId = await this.configHierarchy.get<string>('YNOTE_ORANGE_CLIENT_ID');
    const clientSecret = await this.configHierarchy.get<string>('YNOTE_ORANGE_CLIENT_SECRET');

    if (!apiUrl || !customerKey || !customerSecret) {
      throw new Error('Orange Money configuration incomplete');
    }

    return { apiUrl, customerKey, customerSecret, xAuthToken, channelUserMsisdn, pin, clientId, clientSecret };
  }

  private async getMoMoConfig(): Promise<{
    apiUrl: string;
    tokenUrl: string;
    customerKey: string;
    customerSecret: string;
    clientId: string;
    clientSecret: string;
  }> {
    const apiUrl = await this.configHierarchy.get<string>('YNOTE_MTN_API_URL');
    const tokenUrl = await this.configHierarchy.get<string>('YNOTE_MTN_TOKEN_URL');
    const customerKey = await this.configHierarchy.get<string>('YNOTE_MTN_CUSTOMER_KEY');
    const customerSecret = await this.configHierarchy.get<string>('YNOTE_MTN_CUSTOMER_SECRET');
    const clientId = await this.configHierarchy.get<string>('YNOTE_MTN_CLIENT_ID');
    const clientSecret = await this.configHierarchy.get<string>('YNOTE_MTN_CLIENT_SECRET');

    if (!apiUrl || !tokenUrl || !customerKey || !customerSecret || !clientId || !clientSecret) {
      throw new Error('MTN MoMo configuration incomplete: all fields are required (apiUrl, tokenUrl, customerKey, customerSecret, clientId, clientSecret)');
    }

    console.log('(DEBUG) MTN MoMo config loaded from env:', {
      apiUrl,
      tokenUrl,
      hasCustomerKey: !!customerKey,
      customerKeyLength: customerKey ? customerKey.length : 0,
      hasCustomerSecret: !!customerSecret,
      customerSecretLength: customerSecret ? customerSecret.length : 0,
      hasClientId: !!clientId,
      clientIdLength: clientId ? clientId.length : 0,
      hasClientSecret: !!clientSecret,
      clientSecretLength: clientSecret ? clientSecret.length : 0
    });

    return { apiUrl, tokenUrl, customerKey, customerSecret, clientId, clientSecret };
  }

  /**
   * Génère une référence de paiement unique format LBP-DDMMYYYY-CODEUNIQUE
   * Compatible avec les contraintes Orange Money (max 20 chars) et MTN MoMo
   */
  private generatePaymentReference(): string {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = String(today.getFullYear()).slice(-2); // Prendre les 2 derniers chiffres
    const uniqueCode = Math.random().toString(36).substring(2, 11).toUpperCase(); // 9 chars

    return `LBP-${day}${month}${year}-${uniqueCode}`; // Ex: LBP-140925-A1B2C3D4E (18 chars)
  }

  /**
   * Extrait le message métier explicite d'une erreur Y-Note
   * Priorise les messages dans details.data (inittxnmessage, confirmtxnmessage)
   * Sinon utilise le message de l'erreur Y-Note
   */
  private extractBusinessMessage(ynoteError: { message?: string; details?: { data?: { inittxnmessage?: string; confirmtxnmessage?: string; message?: string } } }): string {
    // Essayer d'extraire le message métier depuis details.data
    if (ynoteError.details?.data) {
      const data = ynoteError.details.data;

      // Orange Money utilise inittxnmessage ou confirmtxnmessage
      if (data.inittxnmessage) {
        return data.inittxnmessage;
      }
      if (data.confirmtxnmessage) {
        return data.confirmtxnmessage;
      }

      // MTN MoMo pourrait utiliser d'autres champs
      if (data.message) {
        return data.message;
      }
    }

    // Si le message Y-Note contient déjà le format "CODE :: MESSAGE", l'utiliser tel quel
    // Sinon utiliser le message de base
    return ynoteError.message || 'Erreur lors du traitement du paiement';
  }

  /**
   * Mappe le statusCode HTTP de Y-Note vers un HttpStatus NestJS approprié
   * Les erreurs métier (4xx) sont mappées vers des codes HTTP correspondants
   * Les erreurs serveur (5xx) sont mappées vers SERVICE_UNAVAILABLE
   */
  private mapYNoteStatusToHttpStatus(ynoteStatusCode?: number): HttpStatus {
    if (!ynoteStatusCode) {
      return HttpStatus.INTERNAL_SERVER_ERROR;
    }

    // Mapper les codes HTTP standards
    switch (ynoteStatusCode) {
      case 400:
        return HttpStatus.BAD_REQUEST;
      case 401:
        return HttpStatus.UNAUTHORIZED;
      case 403:
        return HttpStatus.FORBIDDEN;
      case 404:
        return HttpStatus.NOT_FOUND;
      case 409:
        return HttpStatus.CONFLICT;
      case 417: // Expectation Failed - souvent utilisé pour erreurs métier (solde insuffisant, etc.)
        return HttpStatus.UNPROCESSABLE_ENTITY; // 422 Unprocessable Entity pour erreurs métier de paiement
      case 422:
        return HttpStatus.UNPROCESSABLE_ENTITY;
      case 429:
        return HttpStatus.TOO_MANY_REQUESTS;
      case 500:
      case 502:
      case 503:
      case 504:
        return HttpStatus.SERVICE_UNAVAILABLE;
      default:
        // Pour les autres codes 4xx, utiliser BAD_REQUEST
        if (ynoteStatusCode >= 400 && ynoteStatusCode < 500) {
          return HttpStatus.BAD_REQUEST;
        }
        // Pour les autres codes 5xx, utiliser SERVICE_UNAVAILABLE
        return HttpStatus.SERVICE_UNAVAILABLE;
    }
  }
}
