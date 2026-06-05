import { BadRequestException, HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { LoggerService } from '@lebonplan/shared-logging';
import {
  MoMoPayoutClient,
  OMPayoutClient,
  PayoutResponse,
  YNoteException,
} from '@lebonplan/shared-ynote';
import {
  TransportedHttpSnapshot,
  appendTransportTrace,
  createTransportSnapshot,
} from '@lebonplan/shared-http';
import { PaymentMethod } from '../../domain/enums/payment-method.enum';
import { OwnerType } from '../../domain/enums/owner-type.enum';
import { PhoneOperatorService } from '../services/phone-operator.service';
import { PricingVersionRepository } from '../../repositories/pricing-version.repository';
import { ServiceStatusService } from '../services/service-status.service';
import { ConfigHierarchyService } from '../services/config-hierarchy.service';
import { CashoutResponseDto } from '../dto/wallet.dto';
import { PayoutProviderPricingRules } from '../../domain/pricing/pricing.types';
import { DrizzleAsyncProvider } from '../../database/drizzle.provider';
import { cashouts } from '../../database/schema/cashouts.schema';
import { WalletEventRepository } from '../../repositories/wallet-event.repository';
import {
  WalletCurrency,
} from '../../domain/events/financial-events';

type RequestCashoutInput = {
  ownerType: OwnerType;
  ownerId: string;
  amount: number;
  phoneNumber: string;
  cashoutMethod?: PaymentMethod;
  description?: string;
};

type CashoutTransportErrorResponse = {
  statusCode: number;
  message: string;
  error: TransportedHttpSnapshot;
  trace: TransportedHttpSnapshot[];
};

@Injectable()
export class RequestCashoutUseCase {
  private omCashoutClient: OMPayoutClient | null = null;
  private momoCashoutClient: MoMoPayoutClient | null = null;

  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase,
    private readonly walletEventRepository: WalletEventRepository,
    private readonly pricingVersionRepository: PricingVersionRepository,
    private readonly serviceStatusService: ServiceStatusService,
    private readonly phoneOperatorService: PhoneOperatorService,
    private readonly configHierarchy: ConfigHierarchyService,
    private readonly logger: LoggerService,
  ) {}

  async execute(input: RequestCashoutInput): Promise<CashoutResponseDto> {
    const correlationId = this.logger.getCorrelationId();
    const operatorDetection = input.cashoutMethod
      ? {
          operator: input.cashoutMethod,
          normalizedPhone: this.phoneOperatorService.normalizePhoneNumber(input.phoneNumber),
          isValid: true,
        }
      : this.phoneOperatorService.detectOperator(input.phoneNumber);

    if (!operatorDetection.isValid || !operatorDetection.operator) {
      throw new BadRequestException('Invalid Cameroonian phone number format');
    }

    const providerKey =
      operatorDetection.operator === PaymentMethod.ORANGE_MONEY ? 'orange_cashout' : 'mtn_cashout';
    await this.serviceStatusService.validatePaymentRequest(providerKey);

    const pricingVersion = await this.pricingVersionRepository.findPublished(
      'PAYOUT_PROVIDER_PRICING',
      'GLOBAL',
    );

    if (!pricingVersion) {
      throw new BadRequestException('No published payout pricing is configured');
    }

    const rules = pricingVersion.rules as PayoutProviderPricingRules;

    const providerCode = operatorDetection.operator === PaymentMethod.ORANGE_MONEY ? 'OM' : 'MOMO';
    const providerRule = rules.providers.find((provider) => provider.provider === providerCode);
    if (!providerRule) {
      throw new BadRequestException(`No payout pricing is configured for ${providerCode}`);
    }

    const minimumPayoutInCents = rules.minimumPayoutFcfa * 100;
    if (input.amount < minimumPayoutInCents) {
      throw new BadRequestException(
        `Minimum cashout amount is ${rules.minimumPayoutFcfa} FCFA`,
      );
    }

    // Minimum de retrait configurable (admin) — exprimé en centimes.
    const configuredMinCashout = await this.resolveConfiguredMinCashoutInCents();
    if (configuredMinCashout > 0 && input.amount < configuredMinCashout) {
      throw new BadRequestException(
        `Minimum cashout amount is ${Math.round(configuredMinCashout / 100)} FCFA`,
      );
    }

    const feeAmount = Math.round((input.amount * providerRule.payoutPercent) / 100);
    const totalDebitAmount = input.amount + feeAmount;
    const reference = this.generateCashoutReference();
    const walletAggregate = await this.walletEventRepository.getByOwner(
      input.ownerType,
      input.ownerId,
      rules.currency as WalletCurrency,
    );

    if (walletAggregate.availableBalanceInCents < totalDebitAmount) {
      throw new BadRequestException('Insufficient available balance for this cashout request');
    }

    const [createdCashout] = await this.db
      .insert(cashouts)
      .values({
        reference,
        ownerType: input.ownerType,
        ownerId: input.ownerId,
        cashoutMethod: operatorDetection.operator,
        phoneNumber: operatorDetection.normalizedPhone,
        amount: input.amount,
        feeAmount,
        netAmount: input.amount,
        currency: rules.currency,
        status: 'requested',
        description: input.description ?? null,
        metadata: {
          pricingFamily: pricingVersion.family,
          pricingRevisionId: pricingVersion.id,
          payoutPercent: providerRule.payoutPercent,
        },
        updatedAt: new Date(),
      })
      .returning();

    if (!createdCashout) {
      throw new Error('Cashout creation failed');
    }

    let providerResponse: PayoutResponse | null = null;

    try {
      providerResponse = await this.createCashoutViaSdk(
        {
          amount: Math.round(input.amount / 100),
          phoneNumber: operatorDetection.normalizedPhone,
          callbackUrl: await this.buildCashoutWebhookUrl(operatorDetection.operator),
          orderId: reference,
          transactionCode: createdCashout.id, // UUID unique — requis par Paynote depuis mai 2026
          description: input.description ?? `LeBonPlan - Retrait ${reference}`,
        },
        operatorDetection.operator,
        correlationId,
      );

      walletAggregate.requestCashout({
        reference,
        amountInCents: input.amount,
        feeAmountInCents: feeAmount,
        cashoutMethod: operatorDetection.operator,
        phoneNumber: operatorDetection.normalizedPhone,
        payoutPercent: providerRule.payoutPercent,
      });

      if (providerResponse.status === 'success') {
        walletAggregate.updateTransactionStatus({
          reference,
          type: 'cashout',
          referenceType: 'cashout',
          referenceId: reference,
          status: 'completed',
        });

        if (feeAmount > 0) {
          walletAggregate.updateTransactionStatus({
            reference,
            type: 'cashout_fee',
            referenceType: 'cashout',
            referenceId: reference,
            status: 'completed',
          });
        }
      }

      await this.walletEventRepository.save(walletAggregate);

      const updatedCashout = await this.updateCashoutAfterProviderResponse(
        createdCashout.id,
        providerResponse,
      );

        this.logger.info('Cashout request accepted', {
        ownerType: input.ownerType,
        ownerId: input.ownerId,
        cashoutId: updatedCashout.id,
        reference,
        cashoutMethod: operatorDetection.operator,
        amount: input.amount,
        feeAmount,
        providerStatus: providerResponse.status,
      });

      return {
        id: updatedCashout.id,
        reference: updatedCashout.reference,
        cashoutMethod: updatedCashout.cashoutMethod as PaymentMethod,
        amount: updatedCashout.amount,
        feeAmount: updatedCashout.feeAmount,
        totalDebitAmount,
        phoneNumber: updatedCashout.phoneNumber,
        status: updatedCashout.status,
        wallet: {
          ownerType: walletAggregate.ownerType,
          ownerId: walletAggregate.ownerId,
          currency: walletAggregate.currency,
          availableBalance: walletAggregate.availableBalanceInCents,
          pendingBalance: walletAggregate.pendingBalanceInCents,
          updatedAt: new Date(),
        },
      };
    } catch (error) {
      if (providerResponse) {
        this.logger.error(
          'Cashout provider accepted but local finalization failed',
          error instanceof Error ? error : new Error(String(error)),
          {
            ownerType: input.ownerType,
            ownerId: input.ownerId,
            cashoutId: createdCashout.id,
            reference,
            providerStatus: providerResponse.status,
          },
        );

        throw error instanceof HttpException
          ? error
          : this.createTransportHttpException(
              this.buildCashoutErrorResponse(
                appendTransportTrace(
                  providerResponse.raw ? [providerResponse.raw] : [],
                  this.createLocalSnapshot(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    { message: 'Cashout accepted by provider but local finalization failed' },
                    'payments.request-cashout.local-finalization-error',
                    correlationId,
                  ),
                ),
                this.createLocalSnapshot(
                  HttpStatus.INTERNAL_SERVER_ERROR,
                  { message: 'Cashout accepted by provider but local finalization failed' },
                  'payments.request-cashout.local-finalization-error',
                  correlationId,
                ),
              ),
            );
      }

      const failureReason = this.extractProviderFailureReason(error);
      const failedCashout = await this.db
        .update(cashouts)
        .set({
          status: 'failed',
          failureReason,
          processedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(cashouts.id, createdCashout.id))
        .returning()
        .then((rows) => rows[0] ?? createdCashout);

      this.logger.error(
        'Cashout provider initiation failed',
        error instanceof Error ? error : new Error(String(error)),
        {
          ownerType: input.ownerType,
          ownerId: input.ownerId,
          cashoutId: createdCashout.id,
          reference,
        },
      );

      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          message: failureReason,
        },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  private async resolveConfiguredMinCashoutInCents(): Promise<number> {
    const configured = await this.configHierarchy.get<number | string>(
      'wallet_min_cashout_amount',
      120000,
    );
    const parsed =
      typeof configured === 'number' ? configured : Number.parseInt(String(configured), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  private generateCashoutReference(): string {
    const now = new Date();
    const year = String(now.getFullYear()).slice(-2);
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    return `CSH-${day}${month}${year}-${code}`;
  }

  private async buildCashoutWebhookUrl(cashoutMethod: PaymentMethod): Promise<string> {
    const serviceBaseUrl = (await this.configHierarchy.get<string>(
      'SERVICE_BASE_URL',
      'https://api.lebonplan.cm',
    ))!.replace(/\/+$/, '');
    const serviceUrlPrefix = (await this.configHierarchy.get<string>(
      'SERVICE_URL_PREFIX',
      '/v1/payments-service',
    ))!.replace(/^\/+|\/+$/g, '');
    const baseUrl = serviceUrlPrefix ? `${serviceBaseUrl}/${serviceUrlPrefix}` : serviceBaseUrl;

    switch (cashoutMethod) {
      case PaymentMethod.ORANGE_MONEY:
        return `${baseUrl}/webhooks/ynote/orange/cashout`;
      case PaymentMethod.MTN_MOMO:
        return `${baseUrl}/webhooks/ynote/mtn/cashout`;
      default:
        throw new BadRequestException('Unsupported cashout operator');
    }
  }

  private async createCashoutViaSdk(
    request: {
      amount: number;
      phoneNumber: string;
      callbackUrl: string;
      orderId: string;
      transactionCode: string;
      description: string;
    },
    cashoutMethod: PaymentMethod,
    correlationId?: string,
  ): Promise<PayoutResponse> {
    try {
      switch (cashoutMethod) {
        case PaymentMethod.ORANGE_MONEY:
          await this.ensureOMCashoutClientInitialized(correlationId);
          {
            const response = await this.omCashoutClient!.createPayout(request);
            if (response.status === 'failed') {
              const providerSnapshot = this.createCashoutProviderErrorSnapshot(
                response.raw,
                { message: response.message || 'Orange cashout request failed' },
                'orange-money.create-payout',
                correlationId,
              );
              throw this.createTransportHttpException(
                this.buildCashoutErrorResponse(
                  appendTransportTrace(
                    response.raw ? [response.raw] : [],
                    this.createLocalSnapshot(
                      providerSnapshot.statusCode,
                      providerSnapshot.body,
                      'payments.request-cashout.provider-error',
                      correlationId,
                    ),
                  ),
                  providerSnapshot,
                ),
              );
            }
            return response;
          }
        case PaymentMethod.MTN_MOMO:
          await this.ensureMoMoCashoutClientInitialized(correlationId);
          {
            const response = await this.momoCashoutClient!.createPayout(request);
            if (response.status === 'failed') {
              const providerSnapshot = this.createCashoutProviderErrorSnapshot(
                response.raw,
                { message: response.message || 'MTN cashout request failed' },
                'mtn-momo.create-payout',
                correlationId,
              );
              throw this.createTransportHttpException(
                this.buildCashoutErrorResponse(
                  appendTransportTrace(
                    response.raw ? [response.raw] : [],
                    this.createLocalSnapshot(
                      providerSnapshot.statusCode,
                      providerSnapshot.body,
                      'payments.request-cashout.provider-error',
                      correlationId,
                    ),
                  ),
                  providerSnapshot,
                ),
              );
            }
            return response;
          }
        default:
          throw new BadRequestException('Unsupported cashout operator');
      }
    } catch (error) {
      if (error instanceof YNoteException) {
        const providerSnapshot =
          error.error.raw ??
          this.createExternalSnapshot(
            this.resolveProviderStatusCode(error.error.statusCode),
            error.error.details ?? { message: error.error.message, code: error.error.code },
            'ynote.cashout-error',
            correlationId,
          );

        throw this.createTransportHttpException(
          this.buildCashoutErrorResponse(
            appendTransportTrace(
              [providerSnapshot],
              this.createLocalSnapshot(
                providerSnapshot.statusCode,
                providerSnapshot.body,
                'payments.request-cashout.provider-error',
                correlationId,
              ),
            ),
            providerSnapshot,
          ),
        );
      }

      throw error;
    }
  }

  private async ensureOMCashoutClientInitialized(correlationId?: string): Promise<void> {
    const apiUrl = await this.configHierarchy.get<string>('YNOTE_ORANGE_API_URL');
    const tokenUrl = await this.configHierarchy.get<string>('YNOTE_ORANGE_TOKEN_URL');
    const customerKey = await this.configHierarchy.get<string>('YNOTE_ORANGE_CUSTOMER_KEY');
    const customerSecret = await this.configHierarchy.get<string>('YNOTE_ORANGE_CUSTOMER_SECRET');
    const clientId = await this.configHierarchy.get<string>('YNOTE_ORANGE_CLIENT_ID');
    const clientSecret = await this.configHierarchy.get<string>('YNOTE_ORANGE_CLIENT_SECRET');

    if (!apiUrl || !tokenUrl || !customerKey || !customerSecret || !clientId || !clientSecret) {
      throw new Error('Orange cashout configuration incomplete');
    }

    this.omCashoutClient = new OMPayoutClient(
      {
        apiUrl,
        tokenUrl,
        customerKey,
        customerSecret,
        clientId,
        clientSecret,
      },
      {
        timeout: 30000,
        retries: 3,
        retryDelay: 1000,
        correlationId,
        logger: this.logger,
      },
    );
  }

  private async ensureMoMoCashoutClientInitialized(correlationId?: string): Promise<void> {
    const apiUrl = await this.configHierarchy.get<string>('YNOTE_MTN_API_URL');
    const tokenUrl = await this.configHierarchy.get<string>('YNOTE_MTN_TOKEN_URL');
    const customerKey = await this.configHierarchy.get<string>('YNOTE_MTN_CUSTOMER_KEY');
    const customerSecret = await this.configHierarchy.get<string>('YNOTE_MTN_CUSTOMER_SECRET');
    const clientId = await this.configHierarchy.get<string>('YNOTE_MTN_CLIENT_ID');
    const clientSecret = await this.configHierarchy.get<string>('YNOTE_MTN_CLIENT_SECRET');

    if (!apiUrl || !tokenUrl || !customerKey || !customerSecret || !clientId || !clientSecret) {
      throw new Error('MTN cashout configuration incomplete');
    }

    this.momoCashoutClient = new MoMoPayoutClient(
      {
        apiUrl,
        tokenUrl,
        customerKey,
        customerSecret,
        clientId,
        clientSecret,
      },
      {
        timeout: 30000,
        retries: 3,
        retryDelay: 1000,
        correlationId,
        logger: this.logger,
      },
    );
  }

  private async updateCashoutAfterProviderResponse(
    cashoutId: string,
    providerResponse: PayoutResponse,
  ) {
    const status =
      providerResponse.status === 'success'
        ? 'completed'
        : providerResponse.status === 'failed'
          ? 'failed'
          : 'processing';

    const [cashout] = await this.db
      .update(cashouts)
      .set({
        externalCashoutId: providerResponse.payoutId,
        transactionId: providerResponse.transactionId ?? null,
        status,
        failureReason: status === 'failed' ? providerResponse.message ?? null : null,
        processedAt: status === 'completed' || status === 'failed' ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(cashouts.id, cashoutId))
      .returning();

    if (!cashout) {
      throw new Error(`Cashout not found after provider response: ${cashoutId}`);
    }

    return cashout;
  }

  private extractProviderFailureReason(error: unknown): string {
    if (error instanceof HttpException) {
      const response = error.getResponse();
      if (typeof response === 'string') {
        return response;
      }
      if (
        response &&
        typeof response === 'object' &&
        'error' in response &&
        (response as { error?: { body?: unknown } }).error?.body &&
        typeof (response as { error: { body: { message?: unknown } } }).error.body === 'object' &&
        'message' in (response as { error: { body: { message?: unknown } } }).error.body
      ) {
        return String(
          (response as { error: { body: { message?: unknown } } }).error.body.message ??
            error.message,
        );
      }
      if (response && typeof response === 'object' && 'message' in response) {
        return String((response as { message?: string }).message ?? error.message);
      }
      return error.message;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'Cashout provider initiation failed';
  }

  private resolveProviderStatusCode(statusCode?: number): HttpStatus {
    if (!statusCode || statusCode < 400 || statusCode > 599) {
      return HttpStatus.BAD_GATEWAY;
    }

    return statusCode;
  }

  private createCashoutProviderErrorSnapshot(
    rawSnapshot: TransportedHttpSnapshot | undefined,
    fallbackBody: unknown,
    operation: string,
    correlationId?: string,
  ): TransportedHttpSnapshot {
    if (rawSnapshot && rawSnapshot.statusCode >= 400) {
      return rawSnapshot;
    }

    return this.createExternalSnapshot(
      HttpStatus.UNPROCESSABLE_ENTITY,
      rawSnapshot?.body ?? fallbackBody,
      operation,
      correlationId,
    );
  }

  private buildCashoutErrorResponse(
    trace: TransportedHttpSnapshot[],
    error: TransportedHttpSnapshot,
  ): CashoutTransportErrorResponse {
    return {
      statusCode: error.statusCode,
      message: this.extractSnapshotMessage(error),
      error,
      trace,
    };
  }

  private createTransportHttpException(errorResponse: CashoutTransportErrorResponse): HttpException {
    return new HttpException(errorResponse, errorResponse.statusCode);
  }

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
        transport: 'internal',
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

  private extractSnapshotMessage(snapshot: TransportedHttpSnapshot): string {
    if (typeof snapshot.body === 'string') {
      return snapshot.body;
    }

    if (
      snapshot.body &&
      typeof snapshot.body === 'object' &&
      'message' in snapshot.body &&
      typeof (snapshot.body as { message?: unknown }).message === 'string'
    ) {
      return (snapshot.body as { message: string }).message;
    }

    return 'Cashout provider error';
  }
}
