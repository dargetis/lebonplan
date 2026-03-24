import axios, {
  AxiosError,
  AxiosHeaders,
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
} from 'axios';
import axiosRetry from 'axios-retry';
import CircuitBreaker from 'opossum';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type RetryPolicy = {
  retries: number;
  baseDelayMs?: number;
};

export type BreakerPolicy = {
  enabled?: boolean;
  timeoutMs?: number;
  errorThresholdPercentage: number;
  resetTimeoutMs: number;
};

export type SharedHttpLogger = {
  info?: (message: string, meta?: Record<string, unknown>) => void;
  warn?: (message: string, meta?: Record<string, unknown>) => void;
  error?: (message: string, error?: Error, meta?: Record<string, unknown>) => void;
  debug?: (message: string, meta?: Record<string, unknown>) => void;
};

export type SharedHttpClientOptions = {
  serviceName: string;
  baseUrl: string;
  timeoutMs?: number;
  retry?: RetryPolicy;
  breaker?: BreakerPolicy;
  defaultHeaders?: Record<string, string>;
  logger?: SharedHttpLogger;
  adapter?: 'fetch' | 'xhr' | 'http';
};

export type SharedHttpRequestOptions = {
  path: string;
  method?: HttpMethod;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  responseType?: AxiosRequestConfig['responseType'];
};

export class SharedHttpError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'SharedHttpError';
  }
}

export class SharedHttpClient {
  private readonly http: AxiosInstance;
  private readonly breaker: CircuitBreaker<[AxiosRequestConfig], AxiosResponse<unknown>>;

  constructor(private readonly options: SharedHttpClientOptions) {
    this.http = axios.create({
      baseURL: options.baseUrl,
      timeout: options.timeoutMs ?? 3000,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Service-Name': options.serviceName,
        ...(options.defaultHeaders ?? {}),
      },
      adapter: options.adapter as AxiosRequestConfig['adapter'],
    });

    axiosRetry(this.http, {
      retries: options.retry?.retries ?? 2,
      retryDelay: (retryCount) => {
        const baseDelayMs = options.retry?.baseDelayMs ?? 300;
        return baseDelayMs * Math.max(1, 2 ** (retryCount - 1));
      },
      retryCondition: (error) => {
        if (axiosRetry.isNetworkOrIdempotentRequestError(error)) {
          return true;
        }

        const status = error.response?.status;
        return status !== undefined && status >= 500;
      },
    });

    this.breaker = new CircuitBreaker(
      async (config: AxiosRequestConfig) => this.http.request(config),
      {
        enabled: options.breaker?.enabled ?? true,
        timeout: options.breaker?.timeoutMs ?? Math.max((options.timeoutMs ?? 3000) + 1000, 5000),
        errorThresholdPercentage: options.breaker?.errorThresholdPercentage ?? 50,
        resetTimeout: options.breaker?.resetTimeoutMs ?? 15000,
      },
    );
  }

  async get<T>(
    path: string,
    options: Omit<SharedHttpRequestOptions, 'path' | 'method'> = {},
  ): Promise<T> {
    return this.request<T>({ ...options, path, method: 'GET' });
  }

  async post<T>(
    path: string,
    body?: unknown,
    options: Omit<SharedHttpRequestOptions, 'path' | 'method' | 'body'> = {},
  ): Promise<T> {
    return this.request<T>({ ...options, path, method: 'POST', body });
  }

  async patch<T>(
    path: string,
    body?: unknown,
    options: Omit<SharedHttpRequestOptions, 'path' | 'method' | 'body'> = {},
  ): Promise<T> {
    return this.request<T>({ ...options, path, method: 'PATCH', body });
  }

  async request<T>(request: SharedHttpRequestOptions): Promise<T> {
    const correlationId = this.createCorrelationId();
    const headers = new AxiosHeaders({
      ...(this.options.defaultHeaders ?? {}),
      ...(request.headers ?? {}),
      'X-Service-Name': this.options.serviceName,
      'X-Correlation-Id': correlationId,
    });

    const config: AxiosRequestConfig = {
      url: request.path,
      method: request.method ?? 'GET',
      params: this.normalizeQuery(request.query),
      data: request.body,
      headers,
      timeout: request.timeoutMs ?? this.options.timeoutMs ?? 3000,
      responseType: request.responseType,
    };

    this.options.logger?.debug?.('shared-http request', {
      serviceName: this.options.serviceName,
      method: config.method,
      path: request.path,
      correlationId,
    });

    try {
      const response = await this.breaker.fire(config);
      return response.data as T;
    } catch (error) {
      throw this.toSharedHttpError(error, request.path, correlationId);
    }
  }

  private toSharedHttpError(
    error: unknown,
    path: string,
    correlationId: string,
  ): SharedHttpError {
    if (error instanceof SharedHttpError) {
      return error;
    }

    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      const status = axiosError.response?.status;
      const details = axiosError.response?.data;
      const mapped = new SharedHttpError(
        `HTTP request failed for ${this.options.serviceName}${path}`,
        status,
        axiosError.code,
        details,
      );

      this.options.logger?.error?.('shared-http axios failure', error, {
        serviceName: this.options.serviceName,
        path,
        status,
        correlationId,
      });

      return mapped;
    }

    const breakerError =
      error instanceof Error
        ? new SharedHttpError(
            `Circuit breaker rejected request for ${this.options.serviceName}${path}`,
            undefined,
            'CIRCUIT_BREAKER_ERROR',
            error.message,
          )
        : new SharedHttpError(
            `Unknown HTTP failure for ${this.options.serviceName}${path}`,
            undefined,
            'UNKNOWN_HTTP_ERROR',
            error,
          );

    this.options.logger?.error?.(
      'shared-http breaker failure',
      error instanceof Error ? error : undefined,
      {
        serviceName: this.options.serviceName,
        path,
        correlationId,
      },
    );

    return breakerError;
  }

  private normalizeQuery(query?: SharedHttpRequestOptions['query']): Record<string, string> | undefined {
    if (!query) {
      return undefined;
    }

    return Object.fromEntries(
      Object.entries(query)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => [key, String(value)]),
    );
  }

  private createCorrelationId(): string {
    return `${this.options.serviceName}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function createSharedHttpClient(options: SharedHttpClientOptions): SharedHttpClient {
  return new SharedHttpClient(options);
}
