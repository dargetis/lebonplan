import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { ConfigHierarchyService } from '../application/services/config-hierarchy.service';
import { resolvePromoMarqueeMessages } from '../common/utils/promo-marquee.util';

/**
 * Endpoint PUBLIC (non authentifié) exposant strictement l'état marketing de la
 * promotion "1er achat" pour permettre au frontend public d'afficher (ou non)
 * la bannière. Aucune autre clé de configuration n'est exposée ici : on
 * renvoie uniquement un flag booléen et le montant du bonus converti en FCFA.
 */
@ApiTags('Promotions (public)')
@Controller('promotions')
export class PromotionsPublicController {
  constructor(private readonly configService: ConfigHierarchyService) {}

  @Public()
  @Get('config')
  @ApiOperation({ summary: 'Public first-purchase promotion state (no secrets)' })
  @ApiResponse({ status: 200, description: 'Promotion public config retrieved' })
  async getPublicPromotionConfig(): Promise<{
    firstPurchaseEnabled: boolean;
    firstPurchaseAmountFcfa: number;
    firstPurchaseMinOrderFcfa: number;
    marqueeEnabled: boolean;
    marqueeMessages: string[];
  }> {
    const enabledRaw = await this.configService.get<boolean | string>(
      'promo_first_purchase_enabled',
      false,
    );
    const enabled = enabledRaw === true || enabledRaw === 'true';

    const amountCents = this.toInt(
      await this.configService.get<number | string>('promo_first_purchase_amount', 100000),
      100000,
    );
    const minOrderCents = this.toInt(
      await this.configService.get<number | string>('promo_first_purchase_min_order', 0),
      0,
    );
    const marqueeEnabledRaw = await this.configService.get<boolean | string>(
      'promo_marquee_enabled',
      true,
    );
    const marqueeEnabled = marqueeEnabledRaw === true || marqueeEnabledRaw === 'true';
    const marqueeMessagesRaw = await this.configService.get<unknown>(
      'promo_marquee_messages',
      [],
    );
    const amountFcfa = Math.max(0, Math.floor(amountCents / 100));

    return {
      firstPurchaseEnabled: enabled,
      firstPurchaseAmountFcfa: amountFcfa,
      firstPurchaseMinOrderFcfa: Math.max(0, Math.floor(minOrderCents / 100)),
      marqueeEnabled,
      marqueeMessages: resolvePromoMarqueeMessages(marqueeMessagesRaw, amountFcfa),
    };
  }

  private toInt(value: number | string | undefined, fallback: number): number {
    const parsed = typeof value === 'number' ? value : Number.parseInt(String(value), 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
}
