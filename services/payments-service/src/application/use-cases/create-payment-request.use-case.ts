import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { KafkaProducerService, KAFKA_EVENTS } from '@lebonplan/shared-kafka';
import { PaymentRepository } from '../../repositories/payment.repository';
import { ServiceStatusService } from '../services/service-status.service';
import { PhoneOperatorService } from '../services/phone-operator.service';
import { ConfigHierarchyService } from '../services/config-hierarchy.service';
import { WalletPaymentService } from '../services/wallet-payment.service';
import { PaymentRequestResponseDto } from '../dto/payment-request.dto';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { ConfigService } from '@nestjs/config';
import { OMPaymentClient, MoMoPaymentClient, PaymentResponse, YNoteException } from '@lebonplan/shared-ynote';
import {
  TransportedHttpSnapshot,
  TransportedResult,
  appendTransportTrace,
  createTransportSnapshot,
} from '@lebonplan/shared-http';
import * as crypto from 'crypto';

export interface CreatePaymentRequestInput {
  userId: string;
  orderId: string;
  amount: number;
  phoneNumber?: string;
  paymentMethod?: PaymentMethod;
  /** Montant (en centimes) à prélever sur le solde wallet de l'acheteur. */
  walletAmountToApplyInCents?: number;
  correlationId?: string;
}

/** Clé metadata stockée sur le paiement pour tracer la part wallet (utile au release). */
const WALLET_APPLIED_METADATA_KEY = 'walletAmountAppliedInCents';

@Injectable()
export class CreatePaymentRequestUseCase {
  private omClient: OMPaymentClient | null = null;
  private momoClient: MoMoPaymentClient | null = null;

  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly serviceStatusService: ServiceStatusService,
    private readonly phoneOperatorService: PhoneOperatorService,
    private readonly configHierarchy: ConfigHierarchyService,
    private readonly walletPaymentService: WalletPaymentService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService,
    private readonly configService: ConfigService
  ) { }

  /**
   * This RPC use case always returns a transportable result object.
   * We avoid relying on implicit Nest RPC exception serialization because that
   * loses upstream status/body/headers before escrow can relay them.
   */
  async execute(
    input: CreatePaymentRequestInput,
    requestLogger?: LoggerService,
  ): Promise<TransportedResult<PaymentRequestResponseDto>> {
    const logger = requestLogger || this.logger;
    const startTime = Date.now();
    const trace: TransportedHttpSnapshot[] = [];

    logger.logUseCaseStart('CreatePaymentRequestUseCase', {
      orderId: input.orderId,
      amount: input.amount,
      phoneNumber: input.phoneNumber,
      userId: input.userId
    });

    // Montant wallet à appliquer (borné à [0, total]).
    const requestedWalletAmount = Math.max(0, Math.floor(input.walletAmountToApplyInCents ?? 0));
    const walletAmount = Math.min(requestedWalletAmount, input.amount);
    const remainingAmount = input.amount - walletAmount;
    let walletHeld = false;

    try {

      // 0. Validation préalable du solde wallet (avant tout hold)
      if (walletAmount > 0) {
        const walletEnabled = await this.walletPaymentService.isWalletPaymentEnabled();
        if (!walletEnabled) {
          return this.failureResult(
            trace,
            this.createLocalSnapshot(
              400,
              { message: 'Wallet payment is currently disabled' },
              'payments.create-payment-request.wallet-disabled',
              input.correlationId,
            ),
          );
        }

        const availableBalance = await this.walletPaymentService.getAvailableBalanceInCents(
          input.userId,
        );
        if (availableBalance < walletAmount) {
          return this.failureResult(
            trace,
            this.createLocalSnapshot(
              422,
              {
                message: 'Insufficient wallet balance',
                availableBalanceInCents: availableBalance,
                requestedInCents: walletAmount,
              },
              'payments.create-payment-request.insufficient-wallet-balance',
              input.correlationId,
            ),
          );
        }
      }

      // 0.b. Paiement intégralement couvert par le solde wallet : pas d'appel YNote.
      if (walletAmount > 0 && remainingAmount === 0) {
        await this.walletPaymentService.holdForOrder({
          buyerId: input.userId,
          orderId: input.orderId,
          amountInCents: walletAmount,
        });
        walletHeld = true;

        const walletPaymentId = `wallet_${input.orderId}`;
        await this.emitPaymentCompletedForWallet(input, walletAmount, walletPaymentId);

        const walletResponse = {
          paymentId: walletPaymentId,
          paymentUrl: '',
          operator: 'wallet',
          walletOnly: true,
          walletAmountAppliedInCents: walletAmount,
          remainingAmountInCents: 0,
          expiresAt: new Date().toISOString(),
        };

        trace.push(
          this.createLocalSnapshot(
            200,
            walletResponse,
            'payments.create-payment-request.wallet-only-response',
            input.correlationId,
          ),
        );

        const walletDuration = Date.now() - startTime;
        logger.logUseCaseEnd('CreatePaymentRequestUseCase', true, walletDuration, walletResponse);

        return {
          ok: true,
          data: walletResponse as unknown as PaymentRequestResponseDto,
          trace,
        };
      }

      // 1. Détermination de l'opérateur (US-001)
      if (!input.phoneNumber?.trim()) {
        return this.failureResult(
          trace,
          this.createLocalSnapshot(
            400,
            { message: 'Phone number is required for Mobile Money payment' },
            'payments.create-payment-request.missing-phone',
            input.correlationId,
          ),
        );
      }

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
        return this.failureResult(
          trace,
          this.createLocalSnapshot(
            400,
            { message: 'Invalid Cameroonian phone number format' },
            'payments.create-payment-request.validate-phone',
            input.correlationId,
          ),
        );
      }

      // 2. Validation du statut du service avant création (US-003)
      const providerKey = this.getProviderKey(operatorDetection.operator);
      try {
        await this.serviceStatusService.validatePaymentRequest(providerKey);
      } catch (error) {
        if (error instanceof HttpException) {
          return this.failureResult(
            trace,
            this.createLocalSnapshot(
              error.getStatus(),
              error.getResponse(),
              'payments.create-payment-request.validate-provider-status',
              input.correlationId,
            ),
          );
        }
        throw error;
      }

      // 3. Upsert métier sur orderId uniquement pour les paiements retryables
      const existingPayment = await this.paymentRepository.findByOrderId(input.orderId);
      const canRetryExistingPayment =
        existingPayment?.status === 'failed' || existingPayment?.status === 'cancelled';

      if (existingPayment && !canRetryExistingPayment) {
        return this.failureResult(
          trace,
          this.createLocalSnapshot(
            409,
            {
              message: `Payment request cannot be replaced while status is ${existingPayment.status}`,
            },
            'payments.create-payment-request.validate-payment-state',
            input.correlationId,
          ),
        );
      }

      // 4. Générer une référence de paiement unique (6-16 chars alphanumériques)
      const reference = this.generatePaymentReference();

      // 5. Créer ou mettre à jour l'entrée en base de données
      const paymentMetadata = walletAmount > 0 ? { [WALLET_APPLIED_METADATA_KEY]: walletAmount } : {};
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
            metadata: paymentMetadata,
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
            metadata: paymentMetadata,
          });

      // Hold du solde wallet (capture immédiate) juste avant l'initiation Mobile Money.
      // En cas d'échec/timeout du paiement Mobile Money, le hold sera "released".
      if (walletAmount > 0 && !walletHeld) {
        try {
          await this.walletPaymentService.holdForOrder({
            buyerId: input.userId,
            orderId: input.orderId,
            amountInCents: walletAmount,
          });
          walletHeld = true;
        } catch (holdError) {
          logger.error(
            'Failed to hold wallet amount for split payment',
            holdError instanceof Error ? holdError : new Error(String(holdError)),
            { orderId: input.orderId, walletAmount },
          );
          return this.failureResult(
            trace,
            this.createLocalSnapshot(
              422,
              { message: 'Insufficient wallet balance' },
              'payments.create-payment-request.wallet-hold-failed',
              input.correlationId,
            ),
          );
        }
      }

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
        amount: Math.round(remainingAmount / 100), // Reste à payer en Mobile Money (centimes -> XAF)
        phoneNumber: operatorDetection.normalizedPhone,
        callbackUrl,
        orderId: reference // Utiliser la référence courte pour les APIs externes
      }, operatorDetection.operator, input.correlationId);

      if (ynoteResponse.raw) {
        trace.push(ynoteResponse.raw);
      }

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

      // Pour Orange Direct, stocker le payToken dans metadata (nécessaire pour le status check).
      // IMPORTANT : fusionner avec le metadata existant pour ne pas écraser
      // `walletAmountAppliedInCents` (sinon le release du hold wallet échoue en cas d'échec/timeout).
      if (operatorDetection.operator === PaymentMethod.ORANGE_MONEY && ynoteResponse.paymentToken) {
        const existingMetadata =
          (payment.metadata as Record<string, unknown> | null | undefined) ?? {};
        await this.paymentRepository.update(payment.id, {
          metadata: { ...existingMetadata, payToken: ynoteResponse.paymentToken },
        });
      }

      // 8. Calculer la date d'expiration (15 minutes par défaut)
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      const response = {
        paymentId: payment.id,
        paymentUrl: ynoteResponse.paymentUrl,
        operator: operatorDetection.operator,
        walletOnly: false,
        walletAmountAppliedInCents: walletAmount,
        remainingAmountInCents: remainingAmount,
        expiresAt: expiresAt.toISOString()
      };

      trace.push(
        this.createLocalSnapshot(
          200,
          response,
          'payments.create-payment-request.rpc-response',
          input.correlationId,
        ),
      );

      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreatePaymentRequestUseCase', true, duration, response);

      return {
        ok: true,
        data: response,
        trace,
      };

    } catch (error) {
      const duration = Date.now() - startTime;
      logger.logUseCaseEnd('CreatePaymentRequestUseCase', false, duration);

      // Si un hold wallet a été appliqué mais que le paiement a échoué, on le libère.
      if (walletHeld) {
        await this.walletPaymentService
          .releaseForOrder({
            buyerId: input.userId,
            orderId: input.orderId,
            amountInCents: walletAmount,
            reason: 'payment_request_failed',
          })
          .catch((releaseError) => {
            logger.error(
              'Failed to release wallet hold after payment failure',
              releaseError instanceof Error ? releaseError : new Error(String(releaseError)),
              { orderId: input.orderId, walletAmount },
            );
          });
      }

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

      if (error instanceof HttpException) {
        const statusCode = error.getStatus();
        const body = error.getResponse();
        return this.failureResult(
          trace,
          this.createLocalSnapshot(
            statusCode,
            body,
            'payments.create-payment-request.http-exception',
            input.correlationId,
          ),
        );
      }

      if (error instanceof YNoteException) {
        const ynoteError = error.error;
        const providerSnapshot =
          ynoteError.raw ??
          this.createExternalSnapshot(
            this.mapYNoteStatusToHttpStatus(ynoteError.statusCode),
            ynoteError.details ?? { message: ynoteError.message, code: ynoteError.code },
            'ynote.error',
            input.correlationId,
          );

        const rpcSnapshot = this.createLocalSnapshot(
          providerSnapshot.statusCode,
          providerSnapshot.body,
          'payments.create-payment-request.provider-error',
          input.correlationId,
        );

        logger.warn('Y-Note business error detected', {
          ynoteCode: ynoteError.code,
          ynoteMessage: ynoteError.message,
          forwardedStatus: providerSnapshot.statusCode,
          orderId: input.orderId
        });

        return this.failureResult(
          appendTransportTrace(trace, providerSnapshot),
          rpcSnapshot,
        );
      }

      return this.failureResult(
        trace,
        this.createLocalSnapshot(
          500,
          { message: 'Failed to create payment request' },
          'payments.create-payment-request.unexpected-error',
          input.correlationId,
        ),
      );
    }
  }

  /**
   * Émet payments.payment.completed pour un paiement intégralement réglé via le wallet.
   * Le montant transmis est le total de la commande afin que l'encaissement SYSTEM
   * et la confirmation côté escrow se déroulent comme pour un paiement Mobile Money.
   */
  private async emitPaymentCompletedForWallet(
    input: CreatePaymentRequestInput,
    walletAmount: number,
    walletPaymentId: string,
  ): Promise<void> {
    await this.kafkaProducer.emit(
      KAFKA_EVENTS['payments-service'].PAYMENT_COMPLETED,
      {
        paymentId: walletPaymentId,
        orderId: input.orderId,
        amount: input.amount,
        currency: 'XAF',
        paymentMethod: 'wallet',
        transactionId: walletPaymentId,
        provider: 'wallet',
        paidAt: new Date().toISOString(),
        buyerId: input.userId,
        metadata: {
          walletAmountAppliedInCents: walletAmount,
          remainingAmountInCents: 0,
        },
      },
      input.correlationId,
    );

    this.logger.info('payments.payment.completed event published (wallet-only)', {
      orderId: input.orderId,
      walletAmount,
      paymentId: walletPaymentId,
    });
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
    operator: PaymentMethod,
    correlationId?: string,
  ): Promise<PaymentResponse> {
    switch (operator) {
      case PaymentMethod.ORANGE_MONEY:
        {
          await this.ensureOMClientInitialized(correlationId);
          const omResponse = await this.omClient!.createPayment({
            ...request,
            description: `LeBonPlan - Commande ${request.orderId}`
          });
          return omResponse;
        }

      case PaymentMethod.MTN_MOMO:
        {
          await this.ensureMoMoClientInitialized(correlationId);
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

  private async ensureOMClientInitialized(correlationId?: string): Promise<void> {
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
        retryDelay: 1000,
        correlationId,
        logger: this.logger,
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

  private async ensureMoMoClientInitialized(correlationId?: string): Promise<void> {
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
        retryDelay: 1000,
        correlationId,
        logger: this.logger,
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

  private failureResult(
    trace: TransportedHttpSnapshot[],
    error: TransportedHttpSnapshot,
  ): TransportedResult<PaymentRequestResponseDto> {
    return {
      ok: false,
      error,
      trace: appendTransportTrace(trace, error),
    };
  }

  /**
   * Local snapshots describe what this service decided to return or reject with.
   * They intentionally stay generic so the shared transport contract can be reused
   * outside this repo.
   */
  private createLocalSnapshot(
    statusCode: number,
    body: unknown,
    operation: string,
    correlationId?: string,
  ): TransportedHttpSnapshot {
    return createTransportSnapshot({
      statusCode,
      body,
      correlationId,
      node: {
        system: 'lebonplan',
        component: 'payments-service',
        role: 'service',
        operation,
        transport: 'kafka-rpc',
      },
    });
  }

  private createExternalSnapshot(
    statusCode: number,
    body: unknown,
    operation: string,
    correlationId?: string,
  ): TransportedHttpSnapshot {
    return createTransportSnapshot({
      statusCode,
      body,
      correlationId,
      node: {
        system: 'lebonplan',
        component: 'external-provider',
        role: 'external',
        operation,
        transport: 'http',
      },
    });
  }
}
