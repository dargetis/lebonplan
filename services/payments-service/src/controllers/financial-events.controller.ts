import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, KafkaProducerService } from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';
import { OwnerType } from '../domain/enums/owner-type.enum';
import { WalletEventRepository } from '../repositories/wallet-event.repository';
import { ActorOwnerResolutionService } from '../application/services/actor-owner-resolution.service';
import { TransactionRepository } from '../repositories/transaction.repository';
import { PricingVersionService } from '../application/services/pricing-version.service';

const SYSTEM_OWNER_TYPE: OwnerType = 'SYSTEM';
const SYSTEM_OWNER_ID = 'lebonplan';
const WALLET_CURRENCY = 'XAF' as const;

type PaymentCompletedEvent = {
  paymentId: string;
  orderId: string;
  amount: number;
  currency?: string;
  paymentMethod?: string;
  transactionId?: string;
  provider?: string;
  paidAt?: string;
  buyerId?: string;
};

type EscrowUnderReviewEvent = {
  escrowId: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  shippingId?: string | null;
  packageId?: string | null;
  deliveryId?: string | null;
  underReviewAt?: string;
  relayPointId?: string | null;
  sourceEvent?: string;
};

type EscrowReadyForSettlementEvent = {
  escrowId: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  readyForSettlementAt?: string;
  shippingId?: string | null;
  sourceEvent?: string;
};

type EscrowFundsLockedEvent = {
  escrowId: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  platformFeeAmount?: number;
  shippingId?: string | null;
  relayPointId?: string | null;
  lockedAt?: string;
  sourceEvent?: string;
};

type PackageStepCompletedEvent = {
  packageId: string;
  deliveryId: string;
  orderId: string;
  sellerId: string;
  buyerId: string;
  previousStepId: string;
  previousStepDescription?: string;
  previousStepHandlerId?: string;
  previousStepHandlerType?: 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';
  previousStepRecipientType?: 'SELLER' | 'BUYER' | 'TRANSPORTER' | 'RELAY_POINT';
  previousStepRecipientId?: string;
  previousStepRelayPointId?: string | null;
  previousStepPriceFcfa?: number;
  previousStepPaidBy?: 'BUYER' | 'SELLER' | 'FREE';
  previousStepPricingRefs?: Array<Record<string, unknown>>;
  scannerId?: string;
  scannerRole?: string;
  timestamp?: string | Date;
};

type PackageDeliveredEvent = {
  packageId: string;
  deliveryId: string;
  orderId: string;
  sellerId: string;
  buyerId: string;
  completedAt?: string;
  deliveredAt?: string;
  finalScannerId?: string;
  trackingCode?: string;
  relayPointId?: string | null;
};

@Controller()
export class FinancialEventsController {
  constructor(
    private readonly walletEventRepository: WalletEventRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly actorOwnerResolutionService: ActorOwnerResolutionService,
    private readonly pricingVersionService: PricingVersionService,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly logger: LoggerService,
  ) {}

  @EventPattern(KAFKA_EVENTS['payments-service'].PAYMENT_COMPLETED)
  async handlePaymentCompleted(@Payload() event: PaymentCompletedEvent): Promise<void> {
    if (!event?.paymentId || !event?.orderId || typeof event.amount !== 'number') {
      this.logger.warn('Skipping invalid payments.payment.completed event', {
        event,
      });
      return;
    }

    const systemWallet = await this.walletEventRepository.getByOwner(
      SYSTEM_OWNER_TYPE,
      SYSTEM_OWNER_ID,
      WALLET_CURRENCY,
    );

    systemWallet.credit({
      reference: event.paymentId,
      amountInCents: event.amount,
      type: 'payment_capture',
      label: 'Encaissement paiement',
      status: 'completed',
      balanceAvailability: 'AVAILABLE',
      referenceType: 'payment',
      referenceId: event.paymentId,
      metadata: {
        orderId: event.orderId,
        buyerId: event.buyerId ?? null,
        paymentMethod: event.paymentMethod ?? null,
        provider: event.provider ?? null,
        transactionId: event.transactionId ?? null,
      },
      occurredAt: event.paidAt ? new Date(event.paidAt) : new Date(),
    });

    await this.walletEventRepository.save(systemWallet);

    const paymentProviderFeeAmount = await this.resolvePaymentProviderFeeAmount(event);
    if (paymentProviderFeeAmount > 0) {
      systemWallet.recordTransaction({
        reference: event.paymentId,
        amountInCents: paymentProviderFeeAmount,
        direction: 'OUT',
        type: 'payment_provider_fee',
        label: 'Frais provider paiement',
        status: 'completed',
        referenceType: 'payment',
        referenceId: event.paymentId,
        metadata: {
          orderId: event.orderId,
          buyerId: event.buyerId ?? null,
          paymentMethod: event.paymentMethod ?? null,
          provider: event.provider ?? null,
          pricingFamily: 'PAYMENT_PROVIDER_PRICING',
        },
        fromWalletOwnerType: SYSTEM_OWNER_TYPE,
        fromWalletOwnerId: SYSTEM_OWNER_ID,
        occurredAt: event.paidAt ? new Date(event.paidAt) : new Date(),
      });

      await this.walletEventRepository.save(systemWallet);
    }
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED)
  async handleEscrowFundsLocked(@Payload() event: EscrowFundsLockedEvent): Promise<void> {
    if (!event?.escrowId || !event?.sellerId || typeof event.amount !== 'number') {
      this.logger.warn('Skipping invalid escrow.funds.locked event', {
        event,
      });
      return;
    }

    const occurredAt = event.lockedAt ? new Date(event.lockedAt) : new Date();
    const reference = event.escrowId;

    const systemWallet = await this.walletEventRepository.getByOwner(
      SYSTEM_OWNER_TYPE,
      SYSTEM_OWNER_ID,
      WALLET_CURRENCY,
    );
    const sellerWallet = await this.walletEventRepository.getByOwner(
      'USER',
      event.sellerId,
      WALLET_CURRENCY,
    );

    systemWallet.debit({
      reference,
      amountInCents: event.amount,
      type: 'seller_sale_lock',
      label: 'Réservation vente vendeur',
      allowNegativeBalance: true,
      status: 'completed',
      referenceType: 'escrow',
      referenceId: event.escrowId,
      metadata: {
        orderId: event.orderId,
        sellerId: event.sellerId,
        buyerId: event.buyerId,
        shippingId: event.shippingId ?? null,
        relayPointId: event.relayPointId ?? null,
        sourceEvent: event.sourceEvent ?? KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED,
      },
      toWalletOwnerType: 'USER',
      toWalletOwnerId: event.sellerId,
      occurredAt,
    });

    sellerWallet.credit({
      reference,
      amountInCents: event.amount,
      type: 'seller_sale_lock',
      label: 'Vente en attente',
      status: 'pending',
      balanceAvailability: 'PENDING',
      referenceType: 'escrow',
      referenceId: event.escrowId,
      metadata: {
        orderId: event.orderId,
        sellerId: event.sellerId,
        buyerId: event.buyerId,
        shippingId: event.shippingId ?? null,
        relayPointId: event.relayPointId ?? null,
        sourceEvent: event.sourceEvent ?? KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED,
      },
      fromWalletOwnerType: SYSTEM_OWNER_TYPE,
      fromWalletOwnerId: SYSTEM_OWNER_ID,
      occurredAt,
    });

    await this.walletEventRepository.save(systemWallet);
    await this.walletEventRepository.save(sellerWallet);

    if ((event.platformFeeAmount ?? 0) > 0) {
      systemWallet.recordTransaction({
        reference,
        amountInCents: event.platformFeeAmount ?? 0,
        direction: 'IN',
        type: 'platform_sale_fee',
        label: 'Commission plateforme vente',
        status: 'completed',
        referenceType: 'escrow',
        referenceId: event.escrowId,
        metadata: {
          orderId: event.orderId,
          sellerId: event.sellerId,
          buyerId: event.buyerId,
          pricingFamily: 'ANNOUNCEMENT_PRICING',
          sourceEvent: event.sourceEvent ?? KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED,
        },
        fromWalletOwnerType: 'USER',
        fromWalletOwnerId: event.sellerId,
        toWalletOwnerType: SYSTEM_OWNER_TYPE,
        toWalletOwnerId: SYSTEM_OWNER_ID,
        occurredAt,
      });

      await this.walletEventRepository.save(systemWallet);
    }
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_UNDER_REVIEW)
  async handleEscrowUnderReview(@Payload() event: EscrowUnderReviewEvent): Promise<void> {
    if (!event?.escrowId || !event?.sellerId || typeof event.amount !== 'number') {
      this.logger.warn('Skipping invalid escrow.under.review event', {
        event,
      });
      return;
    }

    this.logger.info(
      'Escrow entered review window; seller funds remain pending until settlement is ready',
      {
        escrowId: event.escrowId,
        orderId: event.orderId,
        sellerId: event.sellerId,
        deliveryId: event.deliveryId ?? null,
        sourceEvent: event.sourceEvent ?? null,
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_STEP_COMPLETED)
  async handlePackageStepCompleted(@Payload() event: PackageStepCompletedEvent): Promise<void> {
    if (!event?.previousStepId || !event?.previousStepPricingRefs?.length) {
      return;
    }

    const amountInCents = Math.max(0, Number(event.previousStepPriceFcfa ?? 0)) * 100;
    if (amountInCents <= 0) {
      return;
    }

    const pricingFamilies = new Set(
      (event.previousStepPricingRefs ?? [])
        .map((ref) => (typeof ref.family === 'string' ? ref.family : null))
        .filter((family): family is string => Boolean(family)),
    );

    const beneficiary = await this.resolveLogisticsBeneficiary(event, pricingFamilies);
    if (!beneficiary) {
      this.logger.warn('Skipping logistics financial translation: no beneficiary resolved', {
        previousStepId: event.previousStepId,
        pricingFamilies: Array.from(pricingFamilies),
        scannerId: event.scannerId ?? null,
      });
      return;
    }

    const occurredAt =
      event.timestamp instanceof Date
        ? event.timestamp
        : event.timestamp
          ? new Date(event.timestamp)
          : new Date();

    const systemWallet = await this.walletEventRepository.getByOwner(
      SYSTEM_OWNER_TYPE,
      SYSTEM_OWNER_ID,
      WALLET_CURRENCY,
    );
    const beneficiaryWallet = await this.walletEventRepository.getByOwner(
      beneficiary.ownerType,
      beneficiary.ownerId,
      WALLET_CURRENCY,
    );

    systemWallet.debit({
      reference: event.previousStepId,
      amountInCents,
      type: beneficiary.systemDebitType,
      label: beneficiary.systemDebitLabel,
      allowNegativeBalance: true,
      referenceType: 'delivery_step',
      referenceId: event.previousStepId,
      metadata: beneficiary.metadata,
      toWalletOwnerType: beneficiary.ownerType,
      toWalletOwnerId: beneficiary.ownerId,
      occurredAt,
    });

    beneficiaryWallet.credit({
      reference: event.previousStepId,
      amountInCents,
      type: beneficiary.creditType,
      label: beneficiary.creditLabel,
      status: 'pending',
      balanceAvailability: 'PENDING',
      referenceType: 'delivery_step',
      referenceId: event.previousStepId,
      metadata: beneficiary.metadata,
      fromWalletOwnerType: SYSTEM_OWNER_TYPE,
      fromWalletOwnerId: SYSTEM_OWNER_ID,
      occurredAt,
    });

    await this.walletEventRepository.save(systemWallet);
    await this.walletEventRepository.save(beneficiaryWallet);
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_DELIVERED)
  async handlePackageDelivered(@Payload() event: PackageDeliveredEvent): Promise<void> {
    if (!event?.deliveryId) {
      this.logger.warn('Skipping invalid logistics.package.delivered event', { event });
      return;
    }

    const transactions = await this.transactionRepository.listPendingSettlementTransactionsByDelivery(
      event.deliveryId,
      ['AGENCY', 'RELAY_POINT', 'TRANSPORTER'],
    );

    if (transactions.length === 0) {
      return;
    }

    const occurredAt = event.deliveredAt ? new Date(event.deliveredAt) : new Date();

    for (const transaction of transactions) {
      const wallet = await this.walletEventRepository.getByOwner(
        transaction.ownerType,
        transaction.ownerId,
        transaction.currency as 'XAF',
      );
      wallet.releasePendingCredit({
        reference: transaction.referenceId,
        amountInCents: transaction.amount,
        type: transaction.type,
        referenceType: transaction.referenceType,
        referenceId: transaction.referenceId,
        targetStatus: 'completed',
        occurredAt,
      });
      await this.walletEventRepository.save(wallet);
    }
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_READY_FOR_SETTLEMENT)
  async handleEscrowReadyForSettlement(
    @Payload() event: EscrowReadyForSettlementEvent,
  ): Promise<void> {
    if (!event?.escrowId || !event?.sellerId || typeof event.amount !== 'number') {
      this.logger.warn('Skipping invalid escrow.ready.for.settlement event', {
        event,
      });
      return;
    }

    const occurredAt = event.readyForSettlementAt ? new Date(event.readyForSettlementAt) : new Date();

    await this.kafkaProducer.sendEscrowSettlementInProgress({
      escrowId: event.escrowId,
      orderId: event.orderId,
      buyerId: event.buyerId,
      sellerId: event.sellerId,
      amount: event.amount,
      shippingId: event.shippingId ?? null,
      sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLEMENT_IN_PROGRESS,
    });

    const sellerWallet = await this.walletEventRepository.getByOwner('USER', event.sellerId, WALLET_CURRENCY);

    sellerWallet.releasePendingCredit({
      reference: event.escrowId,
      amountInCents: event.amount,
      type: 'seller_sale_lock',
      referenceType: 'escrow',
      referenceId: event.escrowId,
      targetStatus: 'completed',
      occurredAt,
    });

    await this.walletEventRepository.save(sellerWallet);

    await this.kafkaProducer.sendEscrowSettled({
      escrowId: event.escrowId,
      orderId: event.orderId,
      buyerId: event.buyerId,
      sellerId: event.sellerId,
      amount: event.amount,
      shippingId: event.shippingId ?? null,
      sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLED,
    });
  }

  private async resolveLogisticsBeneficiary(
    event: PackageStepCompletedEvent,
    pricingFamilies: Set<string>,
  ): Promise<{
    ownerType: OwnerType;
    ownerId: string;
    creditType: string;
    creditLabel: string;
    systemDebitType: string;
    systemDebitLabel: string;
    metadata: Record<string, unknown>;
  } | null> {
    const baseMetadata = {
      orderId: event.orderId,
      deliveryId: event.deliveryId,
      packageId: event.packageId,
      sellerId: event.sellerId,
      buyerId: event.buyerId,
      paidBy: event.previousStepPaidBy ?? null,
      pricingRefs: event.previousStepPricingRefs ?? [],
      stepDescription: event.previousStepDescription ?? null,
      handlerId: event.previousStepHandlerId ?? null,
      handlerType: event.previousStepHandlerType ?? null,
      relayPointId: event.previousStepRelayPointId ?? null,
      scannerId: event.scannerId ?? null,
      scannerRole: event.scannerRole ?? null,
    } satisfies Record<string, unknown>;

    if (pricingFamilies.has('AGENCY_ROUTE_PRICING') && event.previousStepRelayPointId) {
      const agencyId = await this.actorOwnerResolutionService.resolveAgencyIdByRelayPointId(
        event.previousStepRelayPointId,
      );
      if (!agencyId) {
        return null;
      }

      return {
        ownerType: 'AGENCY',
        ownerId: agencyId,
        creditType: 'agency_delivery_credit',
        creditLabel: 'Crédit logistique agence',
        systemDebitType: 'agency_delivery_credit',
        systemDebitLabel: 'Décaissement logistique agence',
        metadata: baseMetadata,
      };
    }

    if (
      pricingFamilies.has('TRANSPORTER_PRICING') &&
      event.previousStepHandlerType === 'TRANSPORTER' &&
      event.previousStepHandlerId
    ) {
      const agencyId = await this.actorOwnerResolutionService.resolveAgencyIdByTransporterId(
        event.previousStepHandlerId,
      );

      return {
        ownerType: agencyId ? 'AGENCY' : 'TRANSPORTER',
        ownerId: agencyId ?? event.previousStepHandlerId,
        creditType: 'transporter_delivery_credit',
        creditLabel: agencyId ? 'Crédit logistique agence' : 'Crédit logistique transporteur',
        systemDebitType: 'transporter_delivery_credit',
        systemDebitLabel: agencyId
          ? 'Décaissement logistique agence'
          : 'Décaissement logistique transporteur',
        metadata: {
          ...baseMetadata,
          agencyId,
          transporterId: event.previousStepHandlerId,
        },
      };
    }

    if (pricingFamilies.has('RELAY_POINT_PRICING')) {
      const relayPointId = event.previousStepRelayPointId ?? event.previousStepRecipientId ?? null;
      if (!relayPointId) {
        return null;
      }

      const agencyId = await this.actorOwnerResolutionService.resolveAgencyIdByRelayPointId(
        relayPointId,
      );

      return {
        ownerType: agencyId ? 'AGENCY' : 'RELAY_POINT',
        ownerId: agencyId ?? relayPointId,
        creditType: 'relay_point_delivery_credit',
        creditLabel: agencyId ? 'Crédit logistique agence' : 'Crédit logistique point relais',
        systemDebitType: 'relay_point_delivery_credit',
        systemDebitLabel: agencyId
          ? 'Décaissement logistique agence'
          : 'Décaissement logistique point relais',
        metadata: {
          ...baseMetadata,
          agencyId,
          relayPointId,
        },
      };
    }

    return null;
  }

  private async resolvePaymentProviderFeeAmount(event: PaymentCompletedEvent): Promise<number> {
    const normalizedProvider = event.provider?.toLowerCase();
    const providerCode =
      event.paymentMethod === 'orange_money' || normalizedProvider?.includes('orange')
        ? 'OM'
        : event.paymentMethod === 'mtn_momo' || normalizedProvider?.includes('mtn')
          ? 'MOMO'
          : null;

    if (!providerCode) {
      return 0;
    }

    try {
      const pricing = await this.pricingVersionService.getPublished(
        {
          family: 'PAYMENT_PROVIDER_PRICING',
          scopeType: 'GLOBAL',
        },
        true,
      );

      const pricingRules = pricing.rules as {
        providers?: Array<{ provider: 'MOMO' | 'OM'; paymentPercent: number }>;
      };
      const providerRules = pricingRules.providers?.find(
        (candidate) => candidate.provider === providerCode,
      );
      if (!providerRules) {
        return 0;
      }

      const amountInFcfa = Math.round(event.amount / 100);
      return Math.round(amountInFcfa * (providerRules.paymentPercent / 100)) * 100;
    } catch (error) {
      this.logger.warn('Unable to resolve payment provider fee pricing for payment event', {
        paymentId: event.paymentId,
        orderId: event.orderId,
        paymentMethod: event.paymentMethod ?? null,
        provider: event.provider ?? null,
        errorMessage: error instanceof Error ? error.message : String(error),
      });
      return 0;
    }
  }
}
