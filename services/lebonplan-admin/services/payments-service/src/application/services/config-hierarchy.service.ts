import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SettingsRepositoryService } from '../../repositories/settings.repository';

@Injectable()
export class ConfigHierarchyService {
  private readonly logger = new Logger(ConfigHierarchyService.name);
  private readonly cache = new Map<string, { value: any; ttl: number }>();
  private readonly defaultCacheTTL = 5 * 60 * 1000; // 5 minutes

  constructor(
    private readonly settingsRepository: SettingsRepositoryService,
    private readonly configService: ConfigService,
  ) {}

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
      
      this.logger.log(`Configuration updated: ${key} = ${stringValue}`);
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
   */
  async initializeDefaults(): Promise<void> {
    const defaults = [
      {
        key: 'PLATFORM_COMMISSION_RATE',
        value: '0.10',
        category: 'payments',
        description: 'Platform commission rate (10%)',
        priority: 0
      },
      {
        key: 'MAX_PAYMENT_ATTEMPTS',
        value: '5',
        category: 'payments',
        description: 'Maximum payment attempts before blocking',
        priority: 0
      },
      {
        key: 'PAYMENT_ATTEMPT_WINDOW_MINUTES',
        value: '10',
        category: 'payments',
        description: 'Time window for payment attempt limits',
        priority: 0
      },
      {
        key: 'WEBHOOK_RETRY_ATTEMPTS',
        value: '3',
        category: 'webhooks',
        description: 'Number of webhook processing retry attempts',
        priority: 0
      },
      {
        key: 'DEFAULT_PAYMENT_TIMEOUT_MINUTES',
        value: '30',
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
        value: 'false',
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
      }
    ];

    for (const setting of defaults) {
      try {
        const existing = await this.settingsRepository.findByKey(setting.key);
        if (!existing) {
          await this.settingsRepository.create(setting);
          this.logger.log(`Initialized default setting: ${setting.key}`);
        }
      } catch (error) {
        this.logger.error(`Error initializing default setting ${setting.key}: ${error.message}`);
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