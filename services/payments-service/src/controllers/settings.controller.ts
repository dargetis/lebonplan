import { Controller, Get, Post, Body, Param, Query, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '@lebonplan/shared-auth';
import { LoggerService } from '@lebonplan/shared-logging';
import { ConfigHierarchyService } from '../application/services/config-hierarchy.service';
import {
  DEFAULT_FIRST_PURCHASE_BANNER_COMPACT_TEXT,
  DEFAULT_FIRST_PURCHASE_BANNER_SUBTITLE,
  DEFAULT_FIRST_PURCHASE_BANNER_TITLE,
} from '../common/utils/promo-banner.util';

@ApiTags('Settings')
@ApiBearerAuth('access-token')
@Controller('settings')
@Roles('admin')
export class SettingsController {
  constructor(
    private readonly configService: ConfigHierarchyService,
    private readonly logger: LoggerService
  ) { }

  @Get()
  @ApiOperation({ summary: 'Get all settings' })
  @ApiResponse({ status: 200, description: 'All settings retrieved' })
  async getAllSettings() {
    const payments = await this.configService.getByCategory('payments');
    const webhooks = await this.configService.getByCategory('webhooks');
    const general = await this.configService.getByCategory('general');
    const service_status = await this.configService.getByCategory('service_status');
    const wallet = await this.configService.getByCategory('wallet');
    const promotions = await this.configService.getByCategory('promotions');

    // Inclure les clés utilisées via configHierarchyService même si elles ne sont pas en DB
    const ynoteConfig = await this.getYNoteConfig();
    const otherConfig = await this.getOtherConfig();
    const walletPromoConfig = await this.getWalletAndPromoConfig();

    return {
      payments: { ...payments, ...ynoteConfig.payments },
      webhooks: { ...webhooks, ...ynoteConfig.webhooks, ...otherConfig.webhooks },
      general: { ...general, ...otherConfig.general },
      service_status,
      wallet: { ...walletPromoConfig.wallet, ...wallet },
      promotions: { ...walletPromoConfig.promotions, ...promotions },
      timestamp: new Date(),
    };
  }

  /**
   * Expose toujours les clés Wallet & Promotions (valeur effective DB → ENV → défaut)
   * afin qu'elles soient visibles et éditables dans l'admin, même avant toute écriture en DB.
   */
  private async getWalletAndPromoConfig(): Promise<{
    wallet: Record<string, any>;
    promotions: Record<string, any>;
  }> {
    const walletDefaults: Record<string, any> = {
      wallet_payment_enabled: true,
      wallet_min_cashout_amount: 120000,
    };
    const promotionsDefaults: Record<string, any> = {
      promo_first_purchase_enabled: false,
      promo_first_purchase_amount: 100000,
      promo_first_purchase_min_order: 0,
      promo_first_purchase_expiry_days: 0,
      promo_first_purchase_banner_title: DEFAULT_FIRST_PURCHASE_BANNER_TITLE,
      promo_first_purchase_banner_subtitle: DEFAULT_FIRST_PURCHASE_BANNER_SUBTITLE,
      promo_first_purchase_banner_compact_text:
        DEFAULT_FIRST_PURCHASE_BANNER_COMPACT_TEXT,
      promo_marquee_enabled: true,
      promo_marquee_messages: [
        '🎁 {{amount}} FCFA offerts pour votre 1er achat',
        '💸 Crédités sur votre solde après réception',
        '🛍️ Réutilisables sur vos prochains achats',
        '🔒 Paiement 100% sécurisé',
      ],
    };

    const wallet: Record<string, any> = {};
    for (const [key, def] of Object.entries(walletDefaults)) {
      wallet[key] = await this.configService.get(key, def);
    }

    const promotions: Record<string, any> = {};
    for (const [key, def] of Object.entries(promotionsDefaults)) {
      promotions[key] = await this.configService.get(key, def);
    }

    return { wallet, promotions };
  }

  /**
   * Récupère les configurations Y-Note (Orange Money et MTN MoMo) même si elles ne sont pas en DB
   */
  private async getYNoteConfig(): Promise<{ payments: Record<string, any>; webhooks: Record<string, any> }> {
    const ynoteKeys = {
      payments: [
        'YNOTE_ORANGE_API_URL',
        'YNOTE_ORANGE_TOKEN_URL',
        'YNOTE_ORANGE_DIRECT_API_URL',
        'YNOTE_ORANGE_CUSTOMER_KEY',
        'YNOTE_ORANGE_CUSTOMER_SECRET',
        'YNOTE_ORANGE_DIRECT_X_AUTH_TOKEN',
        'YNOTE_ORANGE_DIRECT_CHANNEL_USER_MSISDN',
        'YNOTE_ORANGE_DIRECT_PIN',
        'YNOTE_ORANGE_CLIENT_ID',
        'YNOTE_ORANGE_CLIENT_SECRET',
        'YNOTE_MTN_API_URL',
        'YNOTE_MTN_TOKEN_URL',
        'YNOTE_MTN_CUSTOMER_KEY',
        'YNOTE_MTN_CUSTOMER_SECRET',
        'YNOTE_MTN_CLIENT_ID',
        'YNOTE_MTN_CLIENT_SECRET',
      ],
      webhooks: []
    };

    const result: { payments: Record<string, any>; webhooks: Record<string, any> } = {
      payments: {},
      webhooks: {}
    };

    // Récupérer chaque clé via configHierarchyService (DB → ENV → undefined)
    for (const key of ynoteKeys.payments) {
      const value = await this.configService.get(key);
      if (value !== undefined) {
        result.payments[key] = value;
      }
    }

    return result;
  }

  /**
   * Récupère les autres configurations utilisées même si elles ne sont pas en DB
   */
  private async getOtherConfig(): Promise<{ webhooks: Record<string, any>; general: Record<string, any> }> {
    const otherKeys = {
      webhooks: ['WEBHOOK_SECRET'],
      general: ['SERVICE_BASE_URL', 'SERVICE_URL_PREFIX']
    };

    const result: { webhooks: Record<string, any>; general: Record<string, any> } = {
      webhooks: {},
      general: {}
    };

    // Récupérer chaque clé via configHierarchyService (DB → ENV → undefined)
    for (const key of otherKeys.webhooks) {
      const value = await this.configService.get(key);
      if (value !== undefined) {
        result.webhooks[key] = value;
      }
    }

    for (const key of otherKeys.general) {
      const value = await this.configService.get(key);
      if (value !== undefined) {
        result.general[key] = value;
      }
    }

    return result;
  }

  @Get('payments')
  @ApiOperation({ summary: 'Get payment settings' })
  @ApiResponse({ status: 200, description: 'Payment settings retrieved' })
  async getPaymentSettings() {
    return await this.configService.getByCategory('payments');
  }

  @Get(':key')
  @ApiOperation({ summary: 'Get setting by key' })
  @ApiResponse({ status: 200, description: 'Setting retrieved' })
  async getSetting(@Param('key') key: string) {
    const value = await this.configService.get(key);
    return { key, value };
  }

  @Post('initialize-defaults')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialize default settings' })
  @ApiQuery({
    name: 'erase',
    required: false,
    type: Boolean,
    description: 'Force erase existing settings and reinitialize',
    example: false
  })
  @ApiResponse({ status: 200, description: 'Default settings initialized' })
  @ApiResponse({ status: 400, description: 'Settings already exist - use ?erase=true to force reinitialize' })
  async initializeDefaults(@Query('erase') erase?: boolean) {
    try {
      await this.configService.initializeDefaults(erase === true);

      return {
        message: erase ? 'Settings erased and reinitialized successfully' : 'Default settings initialized successfully',
        timestamp: new Date()
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('Settings already exist')) {
        throw new BadRequestException({
          message: error.message,
          statusCode: 400,
          error: 'Bad Request'
        });
      }
      // Re-throw other errors as-is
      throw error;
    }
  }

  @Post(':key')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update setting value' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        value: { type: 'string' },
        category: { type: 'string', default: 'general' },
        description: { type: 'string' }
      },
      required: ['value']
    }
  })
  @ApiResponse({ status: 200, description: 'Setting updated' })
  async updateSetting(
    @Param('key') key: string,
    @Body() body: { value: string; category?: string; description?: string }
  ) {
    if (!body || !body.value) {
      throw new Error('Request body and value are required');
    }

    await this.configService.set(
      key,
      body.value,
      body.category || 'general',
      body.description
    );

    this.logger.info(`Setting updated: ${key} = ${body.value}`, { key, value: body.value });

    return {
      message: 'Setting updated successfully',
      key,
      value: body.value
    };
  }
}
