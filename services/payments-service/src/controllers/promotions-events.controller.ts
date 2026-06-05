import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { KAFKA_EVENTS, unwrapKafkaPayload } from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';
import { OwnerType } from '../domain/enums/owner-type.enum';
import { WalletCurrency } from '../domain/events/financial-events';
import { WalletEventRepository } from '../repositories/wallet-event.repository';
import { ConfigHierarchyService } from '../application/services/config-hierarchy.service';

const BUYER_OWNER_TYPE: OwnerType = 'USER';
const WALLET_CURRENCY: WalletCurrency = 'XAF';

/** Référence stable garantissant un unique bonus par acheteur (idempotence via l'agrégat wallet). */
const FIRST_PURCHASE_REFERENCE = 'first_purchase';
const FIRST_PURCHASE_TYPE = 'promo_first_purchase';

type OrderCompletedEvent = {
  orderId: string;
  buyerId: string;
  totalAmountInCents: number;
  isFirstCompleted?: boolean;
  completedAt?: string;
};

/**
 * Consume `escrow.order.completed` et crédite, si la promotion est active,
 * le bonus "1er achat" sur le wallet de l'acheteur.
 * Idempotence garantie par la clé d'agrégat `wallet_credited:promo_first_purchase:first_purchase`
 * (unique par wallet acheteur) : un seul bonus par utilisateur, même en cas de replay.
 */
@Controller()
export class PromotionsEventsController {
  constructor(
    private readonly walletEventRepository: WalletEventRepository,
    private readonly configHierarchy: ConfigHierarchyService,
    private readonly logger: LoggerService,
  ) {}

  @EventPattern(KAFKA_EVENTS['escrow-sales-service'].ORDER_COMPLETED)
  async handleOrderCompleted(@Payload() event: OrderCompletedEvent): Promise<void> {
    const payload = unwrapKafkaPayload(event);
    if (!payload?.buyerId || !payload?.orderId || typeof payload.totalAmountInCents !== 'number') {
      this.logger.warn('Skipping invalid escrow.order.completed event', { event });
      return;
    }

    // Le bonus ne concerne que le tout premier achat complété.
    if (payload.isFirstCompleted === false) {
      return;
    }

    const enabled = await this.configHierarchy.get<boolean | string>(
      'promo_first_purchase_enabled',
      false,
    );
    if (!(enabled === true || enabled === 'true')) {
      return;
    }

    const bonusAmount = this.toInt(
      await this.configHierarchy.get<number | string>('promo_first_purchase_amount', 100000),
      100000,
    );
    if (bonusAmount <= 0) {
      return;
    }

    const minOrder = this.toInt(
      await this.configHierarchy.get<number | string>('promo_first_purchase_min_order', 0),
      0,
    );
    if (payload.totalAmountInCents < minOrder) {
      this.logger.info('First-purchase bonus skipped: order below minimum', {
        buyerId: payload.buyerId,
        orderId: payload.orderId,
        totalAmountInCents: payload.totalAmountInCents,
        minOrder,
      });
      return;
    }

    const expiryDays = this.toInt(
      await this.configHierarchy.get<number | string>('promo_first_purchase_expiry_days', 0),
      0,
    );
    const expiresAt =
      expiryDays > 0 ? new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000).toISOString() : null;

    const wallet = await this.walletEventRepository.getByOwner(
      BUYER_OWNER_TYPE,
      payload.buyerId,
      WALLET_CURRENCY,
    );

    wallet.credit({
      reference: FIRST_PURCHASE_REFERENCE,
      amountInCents: bonusAmount,
      type: FIRST_PURCHASE_TYPE,
      label: 'Bonus de bienvenue (1er achat)',
      referenceType: 'promo',
      referenceId: FIRST_PURCHASE_REFERENCE,
      status: 'completed',
      balanceAvailability: 'AVAILABLE',
      metadata: {
        orderId: payload.orderId,
        triggerOrderTotalInCents: payload.totalAmountInCents,
        expiresAt,
      },
      occurredAt: payload.completedAt ? new Date(payload.completedAt) : new Date(),
    });

    await this.walletEventRepository.save(wallet);

    this.logger.info('First-purchase bonus granted', {
      buyerId: payload.buyerId,
      orderId: payload.orderId,
      bonusAmount,
      expiresAt,
    });
  }

  private toInt(value: number | string | undefined, fallback: number): number {
    const parsed = typeof value === 'number' ? value : Number.parseInt(String(value), 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
}
