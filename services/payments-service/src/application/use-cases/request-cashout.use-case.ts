import { BadRequestException, HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { LoggerService } from '@lebonplan/shared-logging';
import {
  PayoutResponse,
  YNoteException,
} from '@lebonplan/shared-ynote';
import { MoMoPayoutClient } from '@lebonplan/shared-ynote/momo';
import { OMPayoutClient } from '@lebonplan/shared-ynote/om';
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
          description: input.description ?? `LeBonPlan - Retrait ${reference}`,
        },
        operatorDetection.operator,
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
          : new HttpException(
              'Cashout accepted by provider but local finalization failed',
              HttpStatus.INTERNAL_SERVER_ERROR,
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

      return {
        id: failedCashout.id,
        reference: failedCashout.reference,
        cashoutMethod: failedCashout.cashoutMethod as PaymentMethod,
        amount: failedCashout.amount,
        feeAmount: failedCashout.feeAmount,
        totalDebitAmount,
        phoneNumber: failedCashout.phoneNumber,
        status: failedCashout.status,
        wallet: {
          ownerType: walletAggregate.ownerType,
          ownerId: walletAggregate.ownerId,
          currency: walletAggregate.currency,
          availableBalance: walletAggregate.availableBalanceInCents,
          pendingBalance: walletAggregate.pendingBalanceInCents,
          updatedAt: new Date(),
        },
      };
    }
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
      description: string;
    },
    cashoutMethod: PaymentMethod,
  ): Promise<PayoutResponse> {
    try {
      switch (cashoutMethod) {
        case PaymentMethod.ORANGE_MONEY:
          await this.ensureOMCashoutClientInitialized();
          {
            const response = await this.omCashoutClient!.createPayout(request);
            if (response.status === 'failed') {
              throw new HttpException(
                response.message || 'Orange cashout request failed',
                HttpStatus.BAD_GATEWAY,
              );
            }
            return response;
          }
        case PaymentMethod.MTN_MOMO:
          await this.ensureMoMoCashoutClientInitialized();
          {
            const response = await this.momoCashoutClient!.createPayout(request);
            if (response.status === 'failed') {
              throw new HttpException(
                response.message || 'MTN cashout request failed',
                HttpStatus.BAD_GATEWAY,
              );
            }
            return response;
          }
        default:
          throw new BadRequestException('Unsupported cashout operator');
      }
    } catch (error) {
      if (error instanceof YNoteException) {
        throw new HttpException(
          error.error.message || 'Cashout provider error',
          this.mapYNoteStatusToHttpStatus(error.error.statusCode),
        );
      }

      throw error;
    }
  }

  private async ensureOMCashoutClientInitialized(): Promise<void> {
    if (this.omCashoutClient) {
      return;
    }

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
      },
    );
  }

  private async ensureMoMoCashoutClientInitialized(): Promise<void> {
    if (this.momoCashoutClient) {
      return;
    }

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

  private mapYNoteStatusToHttpStatus(statusCode?: number): HttpStatus {
    if (!statusCode) {
      return HttpStatus.BAD_GATEWAY;
    }

    if (statusCode >= 400 && statusCode < 500) {
      return HttpStatus.BAD_REQUEST;
    }

    if (statusCode >= 500) {
      return HttpStatus.BAD_GATEWAY;
    }

    return HttpStatus.BAD_GATEWAY;
  }
}
