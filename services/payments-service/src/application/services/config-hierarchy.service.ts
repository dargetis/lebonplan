import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from '@lebonplan/shared-logging';
import { SettingsRepositoryService } from '../../repositories/settings.repository';
import { DEFAULT_PROMO_MARQUEE_MESSAGES } from '../../common/utils/promo-marquee.util';
import {
  DEFAULT_FIRST_PURCHASE_BANNER_COMPACT_TEXT,
  DEFAULT_FIRST_PURCHASE_BANNER_SUBTITLE,
  DEFAULT_FIRST_PURCHASE_BANNER_TITLE,
} from '../../common/utils/promo-banner.util';

@Injectable()
export class ConfigHierarchyService {
  private readonly cache = new Map<string, { value: any; ttl: number }>();
  private readonly defaultCacheTTL = 5 * 60 * 1000; // 5 minutes

  constructor(
    private readonly settingsRepository: SettingsRepositoryService,
    private readonly configService: ConfigService,
    private readonly logger: LoggerService
  ) { }

  /**
   * Get configuration value with hierarchy: DB → ENV → Default
   * @param key Configuration key
   * @param defaultValue Default value if not found
   * @param useCache Whether to use caching
   */
  async get<T = string>(key: string, defaultValue?: T, useCache: boolean = true): Promise<T> {
    // Check cache first if enabled
    if (useCache && this.cache.has(key)) {
      const cached = this.cache.get(key)!;
      if (Date.now() < cached.ttl) {
        this.logger.debug(`Cache hit for key: ${key}`);
        return cached.value as T;
      }
      this.cache.delete(key);
    }

    let value: any;

    try {
      // 1. Try database first (highest priority)
      const dbSetting = await this.settingsRepository.findByKey(key);
      if (dbSetting) {
        value = this.parseValue(dbSetting.value);
        this.logger.debug(`DB value found for key: ${key}`);
      }

      // 2. Fallback to environment variable
      if (value === undefined) {
        value = this.configService.get<T>(key);
        if (value !== undefined) {
          this.logger.debug(`ENV value found for key: ${key}`);
        }
      }

      // 3. Finally use default value
      if (value === undefined) {
        value = defaultValue;
        this.logger.debug(`Using default value for key: ${key}`);
      }

      // Cache the result
      if (useCache && value !== undefined) {
        this.cache.set(key, {
          value,
          ttl: Date.now() + this.defaultCacheTTL
        });
      }

      return value as T;

    } catch (error) {
      this.logger.error(`Error getting config for key ${key}: ${error.message}`);

      // Fallback to env and default on DB error
      const envValue = this.configService.get<T>(key);
      return envValue !== undefined ? envValue : defaultValue as T;
    }
  }

  /**
   * Set configuration value in database
   */
  async set(key: string, value: any, category: string = 'general', description?: string): Promise<void> {
    try {
      const stringValue = typeof value === 'string' ? value : JSON.stringify(value);

      await this.settingsRepository.upsert(key, stringValue, category, description);

      // Invalidate cache
      this.cache.delete(key);

      this.logger.info(`Configuration updated: ${key} = ${stringValue}`, { key, value: stringValue });
    } catch (error) {
      this.logger.error(`Error setting config for key ${key}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all settings by category
   */
  async getByCategory(category: string): Promise<Record<string, any>> {
    try {
      const settings = await this.settingsRepository.findByCategory(category);

      const result: Record<string, any> = {};
      settings.forEach(setting => {
        result[setting.key] = this.parseValue(setting.value);
      });

      return result;
    } catch (error) {
      this.logger.error(`Error getting settings for category ${category}: ${error.message}`);
      return {};
    }
  }

  /**
   * Initialize default settings
   * @param erase - Force erase existing settings and reinitialize
   */
  async initializeDefaults(erase: boolean = false): Promise<void> {
    const defaults = [
      {
        key: 'platform_commission_rate',
        value: '0.10',
        category: 'payments',
        description: 'Platform commission rate (10%)',
        priority: 0
      },
      {
        key: 'max_payment_attempts',
        value: '5',
        category: 'payments',
        description: 'Maximum payment attempts before blocking',
        priority: 0
      },
      {
        key: 'payment_attempt_window_minutes',
        value: '10',
        category: 'payments',
        description: 'Time window for payment attempt limits',
        priority: 0
      },
      {
        key: 'webhook_retry_attempts',
        value: '3',
        category: 'webhooks',
        description: 'Number of webhook processing retry attempts',
        priority: 0
      },
      {
        key: 'default_payment_timeout_minutes',
        value: '15',
        category: 'payments',
        description: 'Default payment session timeout',
        priority: 0
      },
      // Service status providers configuration
      {
        key: 'orange_payment_enabled',
        value: 'true',
        category: 'service_status',
        description: 'Enable Orange Money payment processing',
        priority: 0
      },
      {
        key: 'orange_cashout_enabled',
        value: 'true',
        category: 'service_status',
        description: 'Enable Orange Money cashout processing',
        priority: 0
      },
      {
        key: 'mtn_payment_enabled',
        value: 'true',
        category: 'service_status',
        description: 'Enable MTN Mobile Money payment processing',
        priority: 0
      },
      {
        key: 'mtn_cashout_enabled',
        value: 'false',
        category: 'service_status',
        description: 'Enable MTN Mobile Money cashout processing',
        priority: 0
      },
      // Wallet & promotions configuration
      {
        key: 'wallet_payment_enabled',
        value: 'true',
        category: 'wallet',
        description: 'Allow buyers to pay orders using their wallet balance',
        priority: 0
      },
      {
        key: 'wallet_min_cashout_amount',
        value: '120000',
        category: 'wallet',
        description: 'Minimum cashout amount in centimes (120000 = 1200 FCFA)',
        priority: 0
      },
      {
        key: 'promo_first_purchase_enabled',
        value: 'false',
        category: 'promotions',
        description: 'Enable the first-purchase welcome bonus credited to the buyer wallet',
        priority: 0
      },
      {
        key: 'promo_first_purchase_amount',
        value: '100000',
        category: 'promotions',
        description: 'First-purchase bonus amount in centimes (100000 = 1000 FCFA)',
        priority: 0
      },
      {
        key: 'promo_first_purchase_min_order',
        value: '0',
        category: 'promotions',
        description: 'Minimum completed order amount in centimes required to grant the first-purchase bonus (0 = no minimum)',
        priority: 0
      },
      {
        key: 'promo_first_purchase_expiry_days',
        value: '0',
        category: 'promotions',
        description: 'Number of days before the first-purchase bonus expires (0 = never expires)',
        priority: 0
      },
      {
        key: 'promo_marquee_enabled',
        value: 'true',
        category: 'promotions',
        description: 'Afficher la barre publicitaire défilante en haut du site',
        priority: 0
      },
      {
        key: 'promo_marquee_messages',
        value: JSON.stringify(DEFAULT_PROMO_MARQUEE_MESSAGES),
        category: 'promotions',
        description: 'Messages de la barre défilante (un par ligne). Placeholder {{amount}} = montant du bonus 1er achat en FCFA',
        priority: 0
      },
      {
        key: 'promo_first_purchase_banner_title',
        value: DEFAULT_FIRST_PURCHASE_BANNER_TITLE,
        category: 'promotions',
        description: 'Titre de la bannière bonus 1er achat. Placeholders disponibles: {{amount}}, {{min_order}}',
        priority: 0
      },
      {
        key: 'promo_first_purchase_banner_subtitle',
        value: DEFAULT_FIRST_PURCHASE_BANNER_SUBTITLE,
        category: 'promotions',
        description: 'Sous-titre de la bannière bonus 1er achat. Placeholders disponibles: {{amount}}, {{min_order}}',
        priority: 0
      },
      {
        key: 'promo_first_purchase_banner_compact_text',
        value: DEFAULT_FIRST_PURCHASE_BANNER_COMPACT_TEXT,
        category: 'promotions',
        description: 'Texte court affiche sur les zones compactes. Placeholders disponibles: {{amount}}, {{min_order}}',
        priority: 0
      }
    ];

    // Si erase=false, vérifier si des settings existent déjà
    if (!erase) {
      const existingSettings = await this.settingsRepository.findAll();
      if (existingSettings.length > 0) {
        throw new Error('Settings already exist. Use ?erase=true to force reinitialize all settings.');
      }
    }

    // Si erase=true, supprimer tous les settings existants
    if (erase) {
      this.logger.info('Erasing all existing settings');
      await this.settingsRepository.deleteAll();
      this.clearCache(); // Clear cache after deleting
    }

    // Créer les nouveaux settings
    for (const setting of defaults) {
      try {
        await this.settingsRepository.create(setting);
        this.logger.info(`${erase ? 'Reinitialized' : 'Initialized'} default setting: ${setting.key}`, {
          key: setting.key,
          value: setting.value
        });
      } catch (error) {
        this.logger.error(`Error ${erase ? 'reinitializing' : 'initializing'} default setting ${setting.key}: ${error.message}`);
      }
    }
  }

  /**
   * Clear cache for a specific key or all keys
   */
  clearCache(key?: string): void {
    if (key) {
      this.cache.delete(key);
      this.logger.debug(`Cache cleared for key: ${key}`);
    } else {
      this.cache.clear();
      this.logger.debug('All cache cleared');
    }
  }

  /**
   * Parse string value to appropriate type
   */
  private parseValue(value: string): any {
    if (!value) return value;

    // Try to parse as JSON first
    if (value.startsWith('{') || value.startsWith('[')) {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }

    // Parse boolean
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;

    // Parse number
    if (/^-?\d+$/.test(value)) return parseInt(value, 10);
    if (/^-?\d+\.\d+$/.test(value)) return parseFloat(value);

    return value;
  }
}
