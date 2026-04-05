import {
  SharedHttpClient,
  SharedHttpError,
  SharedHttpResponse,
  TransportedHttpSnapshot,
  createTransportSnapshot,
  createSharedHttpClient,
} from '@lebonplan/shared-http';
import { YNoteConfig, YNoteError, YNoteException, YNoteClientOptions, YNoteLogger } from './types';

export class HttpClient {
  private readonly config: YNoteConfig;
  private readonly options: Required<Omit<YNoteClientOptions, 'logger'>> & { logger?: YNoteLogger };
  private readonly enableLogging: boolean;
  private readonly externalLogger?: YNoteLogger;
  private readonly clients = new Map<string, SharedHttpClient>();
  protected readonly correlationId: string;

  constructor(config: YNoteConfig, clientOptions: YNoteClientOptions = {}) {
    this.config = config;
    this.options = {
      timeout: clientOptions.timeout || 30000,
      retries: clientOptions.retries || 3,
      retryDelay: clientOptions.retryDelay || 1000,
      enableLogging: clientOptions.enableLogging || false,
      correlationId: clientOptions.correlationId || this.generateCorrelationId(),
      logger: clientOptions.logger,
    };
    this.enableLogging = this.options.enableLogging;
    this.externalLogger = clientOptions.logger;
    this.correlationId = this.options.correlationId;
  }

  private generateCorrelationId(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  private log(level: 'info' | 'error', message: string, data?: any): void {
    if (!this.enableLogging) return;

    const meta: Record<string, unknown> = {
      correlationId: this.correlationId,
      ...data,
    };

    const label = `[HTTP-${this.correlationId}] ${message}`;

    if (this.externalLogger) {
      if (level === 'error') {
        this.externalLogger.error(label, null, meta);
      } else {
        this.externalLogger.info(label, meta);
      }
    } else {
      // Fallback console avec sérialisation complète
      const serialized = JSON.stringify(meta, null, 2);
      if (level === 'error') {
        console.error(label, serialized);
      } else {
        console.log(label, serialized);
      }
    }
  }

  private maskSensitiveData(data: any): any {
    if (!data || typeof data !== 'object') return data;

    const masked = { ...data };

    if (masked.headers) {
      masked.headers = { ...masked.headers };
      if (masked.headers.Authorization) {
        masked.headers.Authorization = masked.headers.Authorization.startsWith('Basic')
          ? 'Basic ***masked***'
          : 'Bearer ***masked***';
      }
      if (masked.headers['X-AUTH-TOKEN']) {
        masked.headers['X-AUTH-TOKEN'] = '***masked***';
      }
    }

    if (masked.pin) masked.pin = '***masked***';
    if (masked.payToken) masked.payToken = '***masked***';
    if (masked.access_token) masked.access_token = '***masked***';
    if (masked.customersecret) masked.customersecret = '***masked***';
    if (masked.data?.payToken) masked.data = { ...masked.data, payToken: '***masked***' };

    return masked;
  }

  async post<T = any>(
    endpoint: string,
    payload: any,
    headers: Record<string, string> = {},
    baseUrl?: string,
  ): Promise<SharedHttpResponse<T>> {
    const url = baseUrl ? `${baseUrl}${endpoint}` : `${this.config.apiUrl}${endpoint}`;
    const startTime = Date.now();

    this.log('info', 'HTTP POST Request', this.maskSensitiveData({
      url,
      endpoint,
      headers,
      payload,
    }));

    return this.executeWithRetry(async () => {
      const response = await this.getClient(baseUrl).post<T>(endpoint, payload, {
        responseMode: 'full',
        headers: {
          ...headers,
          'X-Correlation-Id': this.correlationId,
        },
      });

      this.log('info', 'HTTP POST Response', {
        url,
        duration: `${Date.now() - startTime}ms`,
        response: this.maskSensitiveData(response),
      });

      return response;
    });
  }

  async get<T = any>(
    endpoint: string,
    headers: Record<string, string> = {},
    baseUrl?: string,
  ): Promise<SharedHttpResponse<T>> {
    const url = baseUrl ? `${baseUrl}${endpoint}` : `${this.config.apiUrl}${endpoint}`;
    const startTime = Date.now();

    this.log('info', 'HTTP GET Request', this.maskSensitiveData({
      url,
      endpoint,
      headers,
    }));

    return this.executeWithRetry(async () => {
      const response = await this.getClient(baseUrl).get<T>(endpoint, {
        responseMode: 'full',
        headers: {
          ...headers,
          'X-Correlation-Id': this.correlationId,
        },
      });

      this.log('info', 'HTTP GET Response', {
        url,
        duration: `${Date.now() - startTime}ms`,
        response: this.maskSensitiveData(response),
      });

      return response;
    });
  }

  private async executeWithRetry<T>(requestFn: () => Promise<T>): Promise<T> {
    try {
      return await requestFn();
    } catch (error) {
      this.log('error', 'HTTP Request Failed', this.maskSensitiveData(this.describeError(error)));
      throw this.transformError(error);
    }
  }

  private transformError(error: any): YNoteException {
    if (error instanceof SharedHttpError) {
      const ynoteError: YNoteError = {
        code: error.status ? `HTTP_${error.status}` : error.code || 'UNKNOWN_HTTP_ERROR',
        message: error.message,
        details: error.details,
        statusCode: error.status,
        raw: error.response
          ? this.createSnapshot('provider.http-request', error.response)
          : undefined,
      };
      return new YNoteException(ynoteError);
    }

    if (error?.code === 'ETIMEDOUT') {
      const ynoteError: YNoteError = {
        code: 'TIMEOUT',
        message: 'Request timeout',
      };
      return new YNoteException(ynoteError);
    }

    const ynoteError: YNoteError = {
      code: 'UNKNOWN_ERROR',
      message: error?.message || 'Unknown error occurred',
      details: error,
    };
    return new YNoteException(ynoteError);
  }

  protected createSnapshot(
    operation: string,
    response: SharedHttpResponse<unknown>,
  ): TransportedHttpSnapshot {
    return createTransportSnapshot({
      statusCode: response.statusCode,
      headers: response.headers,
      body: response.data,
      node: {
        // Keep the shared transport contract explicit at the call site.
        // The shared package must not infer repo identity from environment state.
        system: 'lebonplan',
        component: 'shared-ynote',
        role: 'sdk',
        operation,
        transport: 'http',
      },
      correlationId: response.correlationId || this.correlationId,
    });
  }

  private describeError(error: unknown): Record<string, unknown> {
    if (error instanceof SharedHttpError) {
      return {
        statusCode: error.status,
        code: error.code,
        message: error.message,
        responseBody: error.details,
      };
    }

    if (error instanceof Error) {
      return {
        message: error.message,
        code: (error as Error & { code?: string }).code,
      };
    }

    return {
      message: 'Unknown error occurred',
      details: error,
    };
  }

  private getClient(baseUrl?: string): SharedHttpClient {
    const normalizedBaseUrl = baseUrl || this.config.apiUrl;
    const existingClient = this.clients.get(normalizedBaseUrl);
    if (existingClient) {
      return existingClient;
    }

    const client = createSharedHttpClient({
      serviceName: 'shared-ynote',
      baseUrl: normalizedBaseUrl,
      timeoutMs: this.options.timeout,
      retry: {
        retries: this.options.retries,
        baseDelayMs: this.options.retryDelay,
      },
      breaker: {
        enabled: true,
        errorThresholdPercentage: 50,
        resetTimeoutMs: Math.max(this.options.retryDelay * 10, 5000),
      },
      logger: {
        info: (message, meta) => this.log('info', message, meta),
        debug: (message, meta) => this.log('info', message, meta),
        error: (message, error, meta) =>
          this.log('error', message, {
            error: error?.message,
            ...meta,
          }),
      },
      defaultHeaders: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    this.clients.set(normalizedBaseUrl, client);
    return client;
  }

  protected createAuthHeaders(): Record<string, string> {
    const credentials = `${this.config.clientId}:${this.config.clientSecret}`;
    const encoded = Buffer.from(credentials).toString('base64');

    return {
      Authorization: `Basic ${encoded}`,
    };
  }

  protected createBearerAuthHeaders(token: string): Record<string, string> {
    return {
      Authorization: `Bearer ${token}`,
    };
  }

  protected resolveRequestTarget(
    baseUrl: string,
    configuredTarget: string | undefined,
    defaultEndpoint: string,
  ): { baseUrl: string; endpoint: string } {
    if (!configuredTarget) {
      return { baseUrl, endpoint: defaultEndpoint };
    }

    if (/^https?:\/\//i.test(configuredTarget)) {
      const url = new URL(configuredTarget);
      const endpoint = `${url.pathname}${url.search}` || defaultEndpoint;
      return {
        baseUrl: `${url.protocol}//${url.host}`,
        endpoint,
      };
    }

    if (configuredTarget.startsWith('/')) {
      return { baseUrl, endpoint: configuredTarget };
    }

    return { baseUrl, endpoint: `/${configuredTarget}` };
  }
}
