import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { WalletEventRepository } from '../../repositories/wallet-event.repository';
import { OwnerType } from '../../domain/enums/owner-type.enum';
import { WalletCurrency } from '../../domain/events/financial-events';
import { ConfigHierarchyService } from './config-hierarchy.service';

const BUYER_OWNER_TYPE: OwnerType = 'USER';
const WALLET_CURRENCY: WalletCurrency = 'XAF';

const ORDER_PAYMENT_TYPE = 'order_payment';
const ORDER_PAYMENT_REVERSAL_TYPE = 'order_payment_reversal';

/** Clé metadata stockée sur le paiement pour tracer la part wallet appliquée. */
export const WALLET_APPLIED_METADATA_KEY = 'walletAmountAppliedInCents';

/**
 * Gère l'utilisation du solde wallet de l'acheteur pour payer une commande.
 * Le "hold" est modélisé comme un débit immédiat (capture) du solde disponible ;
 * en cas d'échec du paiement Mobile Money complémentaire, on "release" via un
 * crédit de compensation. L'idempotence est garantie par l'agrégat wallet
 * (clé `wallet_debited:order_payment:<orderId>` / `wallet_credited:order_payment_reversal:<orderId>`).
 */
@Injectable()
export class WalletPaymentService {
  constructor(
    private readonly walletEventRepository: WalletEventRepository,
    private readonly configHierarchy: ConfigHierarchyService,
    private readonly logger: LoggerService,
  ) {}

  async isWalletPaymentEnabled(): Promise<boolean> {
    const enabled = await this.configHierarchy.get<boolean | string>('wallet_payment_enabled', true);
    return enabled === true || enabled === 'true';
  }

  async getAvailableBalanceInCents(buyerId: string): Promise<number> {
    const wallet = await this.walletEventRepository.getByOwner(
      BUYER_OWNER_TYPE,
      buyerId,
      WALLET_CURRENCY,
    );
    return wallet.availableBalanceInCents;
  }

  /**
   * Débite (capture) le montant wallet pour la commande.
   * @throws si le solde disponible est insuffisant.
   */
  async holdForOrder(input: {
    buyerId: string;
    orderId: string;
    amountInCents: number;
  }): Promise<void> {
    const wallet = await this.walletEventRepository.getByOwner(
      BUYER_OWNER_TYPE,
      input.buyerId,
      WALLET_CURRENCY,
    );

    wallet.debit({
      reference: input.orderId,
      amountInCents: input.amountInCents,
      type: ORDER_PAYMENT_TYPE,
      label: 'Paiement commande (solde)',
      referenceType: 'order',
      referenceId: input.orderId,
      status: 'completed',
      toWalletOwnerType: 'SYSTEM',
      toWalletOwnerId: 'lebonplan',
      metadata: { orderId: input.orderId },
    });

    await this.walletEventRepository.save(wallet);

    this.logger.info('Wallet amount held for order', {
      buyerId: input.buyerId,
      orderId: input.orderId,
      amountInCents: input.amountInCents,
    });
  }

  /**
   * Annule le hold wallet (crédit de compensation) en cas d'échec du paiement
   * Mobile Money complémentaire ou d'expiration de la session de paiement.
   * Idempotent : aucun effet si le release a déjà été appliqué.
   */
  async releaseForOrder(input: {
    buyerId: string;
    orderId: string;
    amountInCents: number;
    reason?: string;
  }): Promise<void> {
    if (input.amountInCents <= 0) {
      return;
    }

    const wallet = await this.walletEventRepository.getByOwner(
      BUYER_OWNER_TYPE,
      input.buyerId,
      WALLET_CURRENCY,
    );

    wallet.credit({
      reference: input.orderId,
      amountInCents: input.amountInCents,
      type: ORDER_PAYMENT_REVERSAL_TYPE,
      label: 'Remboursement solde (paiement échoué)',
      referenceType: 'order',
      referenceId: input.orderId,
      status: 'completed',
      balanceAvailability: 'AVAILABLE',
      fromWalletOwnerType: 'SYSTEM',
      fromWalletOwnerId: 'lebonplan',
      metadata: { orderId: input.orderId, reason: input.reason ?? 'payment_failed' },
    });

    await this.walletEventRepository.save(wallet);

    this.logger.warn('Wallet hold released for order', {
      buyerId: input.buyerId,
      orderId: input.orderId,
      amountInCents: input.amountInCents,
      reason: input.reason ?? 'payment_failed',
    });
  }

  /**
   * Libère le hold wallet associé à un paiement (à partir de sa metadata),
   * typiquement lors d'un échec ou d'une expiration de paiement Mobile Money.
   * Idempotent et sans effet si aucune part wallet n'a été appliquée.
   */
  async releaseFromPayment(
    payment: {
      userId?: string | null;
      orderId?: string | null;
      metadata?: Record<string, unknown> | null;
    },
    reason: string,
  ): Promise<void> {
    const appliedRaw = payment.metadata?.[WALLET_APPLIED_METADATA_KEY];
    const appliedAmount = Number(appliedRaw ?? 0);

    if (!payment.userId || !payment.orderId || !Number.isFinite(appliedAmount) || appliedAmount <= 0) {
      return;
    }

    await this.releaseForOrder({
      buyerId: payment.userId,
      orderId: payment.orderId,
      amountInCents: appliedAmount,
      reason,
    });
  }
}
