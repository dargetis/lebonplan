import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, KafkaProducerService, unwrapKafkaPayload } from '@lebonplan/shared-kafka';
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

type EscrowDisputeResolvedEvent = {
  disputeId: string;
  escrowId: string;
  orderId: string;
  resolution: 'REFUND' | 'PARTIAL_REFUND' | 'NORMAL';
  buyerId: string;
  refundAmount: number;
  sellerId: string;
  sellerAmount: number;
  escrowTotalAmount: number;
  resolvedBy?: string;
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
    const payload = unwrapKafkaPayload(event);
    if (!payload?.paymentId || !payload?.orderId || typeof payload.amount !== 'number') {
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
      reference: payload.paymentId,
      amountInCents: payload.amount,
      type: 'payment_capture',
      label: 'Encaissement paiement',
      status: 'completed',
      balanceAvailability: 'AVAILABLE',
      referenceType: 'payment',
      referenceId: payload.paymentId,
      metadata: {
        orderId: payload.orderId,
        buyerId: payload.buyerId ?? null,
        paymentMethod: payload.paymentMethod ?? null,
        provider: payload.provider ?? null,
        transactionId: payload.transactionId ?? null,
      },
      occurredAt: payload.paidAt ? new Date(payload.paidAt) : new Date(),
    });

    await this.walletEventRepository.save(systemWallet);

    const paymentProviderFeeAmount = await this.resolvePaymentProviderFeeAmount(payload);
    if (paymentProviderFeeAmount > 0) {
      systemWallet.recordTransaction({
        reference: payload.paymentId,
        amountInCents: paymentProviderFeeAmount,
        direction: 'OUT',
        type: 'payment_provider_fee',
        label: 'Frais provider paiement',
        status: 'completed',
        referenceType: 'payment',
        referenceId: payload.paymentId,
        metadata: {
          orderId: payload.orderId,
          buyerId: payload.buyerId ?? null,
          paymentMethod: payload.paymentMethod ?? null,
          provider: payload.provider ?? null,
          pricingFamily: 'PAYMENT_PROVIDER_PRICING',
        },
        fromWalletOwnerType: SYSTEM_OWNER_TYPE,
        fromWalletOwnerId: SYSTEM_OWNER_ID,
        occurredAt: payload.paidAt ? new Date(payload.paidAt) : new Date(),
      });

      await this.walletEventRepository.save(systemWallet);
    }
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED)
  async handleEscrowFundsLocked(@Payload() event: EscrowFundsLockedEvent): Promise<void> {
    const payload = unwrapKafkaPayload(event);
    if (!payload?.escrowId || !payload?.sellerId || typeof payload.amount !== 'number') {
      this.logger.warn('Skipping invalid escrow.funds.locked event', {
        event,
      });
      return;
    }

    const occurredAt = payload.lockedAt ? new Date(payload.lockedAt) : new Date();
    const reference = payload.escrowId;

    const systemWallet = await this.walletEventRepository.getByOwner(
      SYSTEM_OWNER_TYPE,
      SYSTEM_OWNER_ID,
      WALLET_CURRENCY,
    );
    const sellerWallet = await this.walletEventRepository.getByOwner(
      'USER',
      payload.sellerId,
      WALLET_CURRENCY,
    );

    systemWallet.debit({
      reference,
      amountInCents: payload.amount,
      type: 'seller_sale_lock',
      label: 'Réservation vente vendeur',
      allowNegativeBalance: true,
      status: 'completed',
      referenceType: 'escrow',
      referenceId: payload.escrowId,
      metadata: {
        orderId: payload.orderId,
        sellerId: payload.sellerId,
        buyerId: payload.buyerId,
        shippingId: payload.shippingId ?? null,
        relayPointId: payload.relayPointId ?? null,
        sourceEvent: payload.sourceEvent ?? KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED,
      },
      toWalletOwnerType: 'USER',
      toWalletOwnerId: payload.sellerId,
      occurredAt,
    });

    sellerWallet.credit({
      reference,
      amountInCents: payload.amount,
      type: 'seller_sale_lock',
      label: 'Vente en attente',
      status: 'pending',
      balanceAvailability: 'PENDING',
      referenceType: 'escrow',
      referenceId: payload.escrowId,
      metadata: {
        orderId: payload.orderId,
        sellerId: payload.sellerId,
        buyerId: payload.buyerId,
        shippingId: payload.shippingId ?? null,
        relayPointId: payload.relayPointId ?? null,
        sourceEvent: payload.sourceEvent ?? KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED,
      },
      fromWalletOwnerType: SYSTEM_OWNER_TYPE,
      fromWalletOwnerId: SYSTEM_OWNER_ID,
      occurredAt,
    });

    await this.walletEventRepository.save(systemWallet);
    await this.walletEventRepository.save(sellerWallet);

    if ((payload.platformFeeAmount ?? 0) > 0) {
      systemWallet.recordTransaction({
        reference,
        amountInCents: payload.platformFeeAmount ?? 0,
        direction: 'IN',
        type: 'platform_sale_fee',
        label: 'Commission plateforme vente',
        status: 'completed',
        referenceType: 'escrow',
        referenceId: payload.escrowId,
        metadata: {
          orderId: payload.orderId,
          sellerId: payload.sellerId,
          buyerId: payload.buyerId,
          pricingFamily: 'ANNOUNCEMENT_PRICING',
          sourceEvent: payload.sourceEvent ?? KAFKA_EVENTS['escrow-sales-service'].ESCROW_FUNDS_LOCKED,
        },
        fromWalletOwnerType: 'USER',
        fromWalletOwnerId: payload.sellerId,
        toWalletOwnerType: SYSTEM_OWNER_TYPE,
        toWalletOwnerId: SYSTEM_OWNER_ID,
        occurredAt,
      });

      await this.walletEventRepository.save(systemWallet);
    }
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_UNDER_REVIEW)
  async handleEscrowUnderReview(@Payload() event: EscrowUnderReviewEvent): Promise<void> {
    const payload = unwrapKafkaPayload(event);
    if (!payload?.escrowId || !payload?.sellerId || typeof payload.amount !== 'number') {
      this.logger.warn('Skipping invalid escrow.under.review event', {
        event,
      });
      return;
    }

    this.logger.info(
      'Escrow entered review window; seller funds remain pending until settlement is ready',
      {
        escrowId: payload.escrowId,
        orderId: payload.orderId,
        sellerId: payload.sellerId,
        deliveryId: payload.deliveryId ?? null,
        sourceEvent: payload.sourceEvent ?? null,
      },
    );
  }

  @EventPattern(KAFKA_EVENTS['logistics-service'].PACKAGE_STEP_COMPLETED)
  async handlePackageStepCompleted(@Payload() event: PackageStepCompletedEvent): Promise<void> {
    const payload = unwrapKafkaPayload(event);
    if (!payload?.previousStepId || !payload?.previousStepPricingRefs?.length) {
      return;
    }

    const amountInCents = Math.max(0, Number(payload.previousStepPriceFcfa ?? 0)) * 100;
    if (amountInCents <= 0) {
      return;
    }

    const pricingFamilies = new Set(
      (payload.previousStepPricingRefs ?? [])
        .map((ref) => (typeof ref.family === 'string' ? ref.family : null))
        .filter((family): family is string => Boolean(family)),
    );

    const beneficiary = await this.resolveLogisticsBeneficiary(payload, pricingFamilies);
    if (!beneficiary) {
      this.logger.warn('Skipping logistics financial translation: no beneficiary resolved', {
        previousStepId: payload.previousStepId,
        pricingFamilies: Array.from(pricingFamilies),
        scannerId: payload.scannerId ?? null,
      });
      return;
    }

    const occurredAt =
      payload.timestamp instanceof Date
        ? payload.timestamp
        : payload.timestamp
          ? new Date(payload.timestamp)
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
      reference: payload.previousStepId,
      amountInCents,
      type: beneficiary.systemDebitType,
      label: beneficiary.systemDebitLabel,
      allowNegativeBalance: true,
      referenceType: 'delivery_step',
      referenceId: payload.previousStepId,
      metadata: beneficiary.metadata,
      toWalletOwnerType: beneficiary.ownerType,
      toWalletOwnerId: beneficiary.ownerId,
      occurredAt,
    });

    beneficiaryWallet.credit({
      reference: payload.previousStepId,
      amountInCents,
      type: beneficiary.creditType,
      label: beneficiary.creditLabel,
      status: 'pending',
      balanceAvailability: 'PENDING',
      referenceType: 'delivery_step',
      referenceId: payload.previousStepId,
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
    const payload = unwrapKafkaPayload(event);
    if (!payload?.deliveryId) {
      this.logger.warn('Skipping invalid logistics.package.delivered event', { event });
      return;
    }

    const transactions = await this.transactionRepository.listPendingSettlementTransactionsByDelivery(
      payload.deliveryId,
      ['AGENCY', 'RELAY_POINT', 'TRANSPORTER'],
    );

    if (transactions.length === 0) {
      return;
    }

    const occurredAt = payload.deliveredAt ? new Date(payload.deliveredAt) : new Date();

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
    const payload = unwrapKafkaPayload(event);
    if (!payload?.escrowId || !payload?.sellerId || typeof payload.amount !== 'number') {
      this.logger.warn('Skipping invalid escrow.ready.for.settlement event', {
        event,
      });
      return;
    }

    const occurredAt = payload.readyForSettlementAt ? new Date(payload.readyForSettlementAt) : new Date();

    await this.kafkaProducer.sendEscrowSettlementInProgress({
      escrowId: payload.escrowId,
      orderId: payload.orderId,
      buyerId: payload.buyerId,
      sellerId: payload.sellerId,
      amount: payload.amount,
      shippingId: payload.shippingId ?? null,
      sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLEMENT_IN_PROGRESS,
    });

    const sellerWallet = await this.walletEventRepository.getByOwner('USER', payload.sellerId, WALLET_CURRENCY);

    sellerWallet.releasePendingCredit({
      reference: payload.escrowId,
      amountInCents: payload.amount,
      type: 'seller_sale_lock',
      referenceType: 'escrow',
      referenceId: payload.escrowId,
      targetStatus: 'completed',
      occurredAt,
    });

    await this.walletEventRepository.save(sellerWallet);

    await this.kafkaProducer.sendEscrowSettled({
      escrowId: payload.escrowId,
      orderId: payload.orderId,
      buyerId: payload.buyerId,
      sellerId: payload.sellerId,
      amount: payload.amount,
      shippingId: payload.shippingId ?? null,
      sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLED,
    });
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_RESOLVED)
  async handleEscrowDisputeResolved(@Payload() event: EscrowDisputeResolvedEvent): Promise<void> {
    const payload = unwrapKafkaPayload(event);
    if (!payload?.escrowId || !payload?.resolution) {
      this.logger.warn('Skipping invalid escrow.dispute.resolved event', { event });
      return;
    }

    const occurredAt = new Date();
    const { escrowId, orderId, buyerId, sellerId, resolution, refundAmount, sellerAmount, escrowTotalAmount } = payload;

    this.logger.info('Processing dispute resolution financial event', {
      escrowId,
      orderId,
      resolution,
      refundAmount,
      sellerAmount
    });

    if (resolution === 'NORMAL') {
      // Same as ESCROW_READY_FOR_SETTLEMENT: release seller's pending credit
      await this.kafkaProducer.sendEscrowSettlementInProgress({
        escrowId,
        orderId,
        buyerId,
        sellerId,
        amount: escrowTotalAmount,
        shippingId: null,
        sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLEMENT_IN_PROGRESS,
      });

      const sellerWallet = await this.walletEventRepository.getByOwner('USER', sellerId, WALLET_CURRENCY);
      sellerWallet.releasePendingCredit({
        reference: escrowId,
        amountInCents: escrowTotalAmount,
        type: 'seller_sale_lock',
        referenceType: 'escrow',
        referenceId: escrowId,
        targetStatus: 'completed',
        occurredAt,
      });
      await this.walletEventRepository.save(sellerWallet);

      await this.kafkaProducer.sendEscrowSettled({
        escrowId,
        orderId,
        buyerId,
        sellerId,
        amount: escrowTotalAmount,
        shippingId: null,
        sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLED,
      });
      return;
    }

    if (resolution === 'REFUND') {
      // Total refund to buyer — cancel seller's pending, credit buyer from system
      const sellerWallet = await this.walletEventRepository.getByOwner('USER', sellerId, WALLET_CURRENCY);
      const systemWallet = await this.walletEventRepository.getByOwner(SYSTEM_OWNER_TYPE, SYSTEM_OWNER_ID, WALLET_CURRENCY);
      const buyerWallet = await this.walletEventRepository.getByOwner('USER', buyerId, WALLET_CURRENCY);

      // Cancel seller's pending credit
      sellerWallet.updateTransactionStatus({
        reference: escrowId,
        type: 'seller_sale_lock',
        referenceType: 'escrow',
        referenceId: escrowId,
        status: 'cancelled',
        occurredAt,
      });

      // Restore system wallet (reverse the lock-out)
      systemWallet.credit({
        reference: `${escrowId}:dispute_refund_reversal`,
        amountInCents: escrowTotalAmount,
        type: 'dispute_refund_reversal',
        label: 'Annulation réservation vente — litige',
        referenceType: 'escrow',
        referenceId: escrowId,
        metadata: { orderId, sellerId, buyerId, disputeId: payload.disputeId ?? null },
        occurredAt,
      });

      // Debit system toward buyer
      systemWallet.debit({
        reference: `${escrowId}:dispute_refund_to_buyer`,
        amountInCents: escrowTotalAmount,
        type: 'dispute_refund_to_buyer',
        label: 'Remboursement litige — acheteur',
        referenceType: 'escrow',
        referenceId: escrowId,
        metadata: { orderId, sellerId, buyerId },
        toWalletOwnerType: 'USER',
        toWalletOwnerId: buyerId,
        occurredAt,
      });

      // Credit buyer
      buyerWallet.credit({
        reference: `${escrowId}:dispute_refund`,
        amountInCents: escrowTotalAmount,
        type: 'dispute_refund',
        label: 'Remboursement litige',
        referenceType: 'escrow',
        referenceId: escrowId,
        metadata: { orderId, sellerId },
        fromWalletOwnerType: SYSTEM_OWNER_TYPE,
        fromWalletOwnerId: SYSTEM_OWNER_ID,
        occurredAt,
      });

      await this.walletEventRepository.save(sellerWallet);
      await this.walletEventRepository.save(systemWallet);
      await this.walletEventRepository.save(buyerWallet);
      return;
    }

    if (resolution === 'PARTIAL_REFUND' && sellerAmount > 0 && refundAmount > 0) {
      // Release seller's share from pending to available
      const sellerWallet = await this.walletEventRepository.getByOwner('USER', sellerId, WALLET_CURRENCY);
      const systemWallet = await this.walletEventRepository.getByOwner(SYSTEM_OWNER_TYPE, SYSTEM_OWNER_ID, WALLET_CURRENCY);
      const buyerWallet = await this.walletEventRepository.getByOwner('USER', buyerId, WALLET_CURRENCY);

      // Release seller's portion to available
      sellerWallet.releasePendingCredit({
        reference: `${escrowId}:partial_settlement`,
        amountInCents: sellerAmount,
        type: 'seller_sale_lock',
        referenceType: 'escrow',
        referenceId: escrowId,
        targetStatus: 'completed',
        occurredAt,
      });

      // Cancel the buyer's portion from seller's pending
      sellerWallet.updateTransactionStatus({
        reference: `${escrowId}:partial_refund_cancel`,
        type: 'seller_sale_lock_partial_refund',
        referenceType: 'escrow',
        referenceId: escrowId,
        status: 'cancelled',
        occurredAt,
      });

      // Restore partial amount to system
      systemWallet.credit({
        reference: `${escrowId}:dispute_partial_refund_reversal`,
        amountInCents: refundAmount,
        type: 'dispute_partial_refund_reversal',
        label: 'Annulation partielle réservation vente — litige',
        referenceType: 'escrow',
        referenceId: escrowId,
        metadata: { orderId, sellerId, buyerId, sellerAmount, refundAmount },
        occurredAt,
      });

      // Debit system toward buyer (partial refund)
      systemWallet.debit({
        reference: `${escrowId}:dispute_partial_refund_to_buyer`,
        amountInCents: refundAmount,
        type: 'dispute_partial_refund_to_buyer',
        label: 'Remboursement partiel litige — acheteur',
        referenceType: 'escrow',
        referenceId: escrowId,
        metadata: { orderId, sellerId, buyerId },
        toWalletOwnerType: 'USER',
        toWalletOwnerId: buyerId,
        occurredAt,
      });

      // Credit buyer (partial refund)
      buyerWallet.credit({
        reference: `${escrowId}:dispute_partial_refund`,
        amountInCents: refundAmount,
        type: 'dispute_partial_refund',
        label: 'Remboursement partiel litige',
        referenceType: 'escrow',
        referenceId: escrowId,
        metadata: { orderId, sellerId },
        fromWalletOwnerType: SYSTEM_OWNER_TYPE,
        fromWalletOwnerId: SYSTEM_OWNER_ID,
        occurredAt,
      });

      await this.walletEventRepository.save(sellerWallet);
      await this.walletEventRepository.save(systemWallet);
      await this.walletEventRepository.save(buyerWallet);

      // Emit settlement events for the seller's portion
      await this.kafkaProducer.sendEscrowSettled({
        escrowId,
        orderId,
        buyerId,
        sellerId,
        amount: sellerAmount,
        shippingId: null,
        sourceEvent: KAFKA_EVENTS['escrow-sales-service'].ESCROW_SETTLED,
      });
    }
  }

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ESCROW_DISPUTE_CLOSED_BY_AGREEMENT)
  async handleDisputeClosedByAgreement(@Payload() event: EscrowDisputeResolvedEvent): Promise<void> {
    const payload = unwrapKafkaPayload(event);
    if (!payload?.escrowId || payload.resolution !== 'NORMAL') return;

    // Forward to the same NORMAL handler logic
    await this.handleEscrowDisputeResolved({
      ...payload,
      resolution: 'NORMAL'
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
