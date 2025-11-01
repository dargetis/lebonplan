import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { ConfigHierarchyService } from './config-hierarchy.service';

export interface ServiceStatusInfo {
  name: string;
  enabled: boolean;
  lastChecked: Date;
}

export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: Date;
  providers: ServiceStatusInfo[];
  message: string;
}

@Injectable()
export class ServiceStatusService {
  private readonly providerKeys = {
    'orange_payment': 'orange_payment_enabled',
    'orange_cashout': 'orange_cashout_enabled',
    'mtn_payment': 'mtn_payment_enabled',
    'mtn_cashout': 'mtn_cashout_enabled'
  } as const;

  constructor(
    private readonly configHierarchy: ConfigHierarchyService,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Check if a specific provider is enabled
   */
  async isProviderEnabled(provider: keyof typeof this.providerKeys): Promise<boolean> {
    try {
      const configKey = this.providerKeys[provider];
      if (!configKey) {
        this.logger.warn('Unknown provider requested', { provider });
        return false;
      }

      const enabled = await this.configHierarchy.get<boolean>(configKey, false);
      this.logger.debug('Provider status checked', { provider, enabled });
      
      return enabled;
    } catch (error) {
      this.logger.error('Failed to check provider status', 
        error instanceof Error ? error : new Error(String(error)), 
        { provider }
      );
      return false;
    }
  }

  /**
   * Get list of all enabled providers
   */
  async getEnabledProviders(): Promise<string[]> {
    const enabledProviders: string[] = [];
    
    for (const provider of Object.keys(this.providerKeys) as (keyof typeof this.providerKeys)[]) {
      const isEnabled = await this.isProviderEnabled(provider);
      if (isEnabled) {
        enabledProviders.push(provider);
      }
    }

    this.logger.debug('Retrieved enabled providers list', { 
      enabledProviders, 
      count: enabledProviders.length 
    });
    
    return enabledProviders;
  }

  /**
   * Get detailed status information for all providers
   */
  async getProvidersStatus(): Promise<ServiceStatusInfo[]> {
    const providers: ServiceStatusInfo[] = [];
    const now = new Date();

    for (const provider of Object.keys(this.providerKeys) as (keyof typeof this.providerKeys)[]) {
      const enabled = await this.isProviderEnabled(provider);
      
      providers.push({
        name: provider,
        enabled,
        lastChecked: now
      });
    }

    this.logger.debug('Retrieved providers status', { 
      totalProviders: providers.length,
      enabledCount: providers.filter(p => p.enabled).length
    });

    return providers;
  }

  /**
   * Perform comprehensive health check
   */
  async getHealthStatus(): Promise<HealthCheckResponse> {
    try {
      const providers = await this.getProvidersStatus();
      const enabledCount = providers.filter(p => p.enabled).length;
      const isHealthy = enabledCount > 0;

      const response: HealthCheckResponse = {
        status: isHealthy ? 'healthy' : 'unhealthy',
        timestamp: new Date(),
        providers,
        message: isHealthy 
          ? `Service is healthy with ${enabledCount}/${providers.length} providers enabled`
          : 'Service is unhealthy - no providers are enabled'
      };

      this.logger.info('Health check completed', { 
        status: response.status, 
        enabledProviders: enabledCount,
        totalProviders: providers.length
      });
      
      return response;
    } catch (error) {
      this.logger.error('Health check failed', 
        error instanceof Error ? error : new Error(String(error))
      );
      
      return {
        status: 'unhealthy',
        timestamp: new Date(),
        providers: [],
        message: `Health check failed: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Validate if payment request can be processed for given provider
   */
  async validatePaymentRequest(provider: keyof typeof this.providerKeys): Promise<void> {
    const isEnabled = await this.isProviderEnabled(provider);
    
    if (!isEnabled) {
      this.logger.warn('Payment request rejected - provider disabled', { provider });
      throw new HttpException(
        `Payment provider ${provider} is currently unavailable`,
        HttpStatus.SERVICE_UNAVAILABLE
      );
    }
    
    this.logger.debug('Payment request validated for provider', { provider });
  }
}