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
  responseMode?: 'data' | 'full';
};

export type SharedHttpHeaders = Record<string, string | string[]>;

export type SharedHttpResponse<T> = {
  statusCode: number;
  headers: SharedHttpHeaders;
  data: T;
  correlationId: string;
};

/**
 * Generic provenance information for a response snapshot.
 * The shared package must stay reusable across repos, so nothing here
 * should assume a specific microservice topology.
 */
export type TransportNode = {
  system: string;
  component: string;
  role: 'http-client' | 'sdk' | 'service' | 'gateway' | 'transport' | 'external' | string;
  operation: string;
  transport: 'http' | 'kafka-rpc' | 'event' | 'internal' | string;
};

/**
 * A transportable snapshot of a response observed at one node in the chain.
 * Each service can append its own snapshot without mutating upstream ones.
 */
export type TransportedHttpSnapshot = {
  statusCode: number;
  headers: SharedHttpHeaders;
  body: unknown;
  node: TransportNode;
  correlationId?: string;
  timestamp: string;
};

export type TransportedResult<T> =
  | {
      ok: true;
      data: T;
      trace: TransportedHttpSnapshot[];
    }
  | {
      ok: false;
      error: TransportedHttpSnapshot;
      trace: TransportedHttpSnapshot[];
    };

export function createTransportSnapshot(input: {
  statusCode: number;
  headers?: SharedHttpHeaders;
  body: unknown;
  node: TransportNode;
  correlationId?: string;
  timestamp?: string;
}): TransportedHttpSnapshot {
  return {
    statusCode: input.statusCode,
    headers: input.headers ?? {},
    body: input.body,
    node: input.node,
    correlationId: input.correlationId,
    timestamp: input.timestamp ?? new Date().toISOString(),
  };
}

export function appendTransportTrace(
  trace: TransportedHttpSnapshot[] | undefined,
  snapshot: TransportedHttpSnapshot,
): TransportedHttpSnapshot[] {
  return [...(trace ?? []), snapshot];
}

export class SharedHttpError extends Error {
  readonly status?: number;

  constructor(
    message: string,
    status?: number,
    readonly code?: string,
    readonly details?: unknown,
    readonly response?: SharedHttpResponse<unknown>,
  ) {
    super(message);
    this.name = 'SharedHttpError';
    this.status = status ?? response?.statusCode;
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
    options: Omit<SharedHttpRequestOptions, 'path' | 'method'> & { responseMode: 'full' },
  ): Promise<SharedHttpResponse<T>>;
  async get<T>(
    path: string,
    options?: Omit<SharedHttpRequestOptions, 'path' | 'method'> & { responseMode?: 'data' },
  ): Promise<T>;
  async get<T>(
    path: string,
    options: Omit<SharedHttpRequestOptions, 'path' | 'method'> = {},
  ): Promise<T | SharedHttpResponse<T>> {
    const request: SharedHttpRequestOptions = { ...options, path, method: 'GET' };
    const fullResponse = await this.executeRequest<T>(request);
    return request.responseMode === 'full' ? fullResponse : fullResponse.data;
  }

  async post<T>(
    path: string,
    body: unknown,
    options: Omit<SharedHttpRequestOptions, 'path' | 'method' | 'body'> & {
      responseMode: 'full';
    },
  ): Promise<SharedHttpResponse<T>>;
  async post<T>(
    path: string,
    body?: unknown,
    options?: Omit<SharedHttpRequestOptions, 'path' | 'method' | 'body'> & {
      responseMode?: 'data';
    },
  ): Promise<T>;
  async post<T>(
    path: string,
    body?: unknown,
    options: Omit<SharedHttpRequestOptions, 'path' | 'method' | 'body'> = {},
  ): Promise<T | SharedHttpResponse<T>> {
    const request: SharedHttpRequestOptions = { ...options, path, method: 'POST', body };
    const fullResponse = await this.executeRequest<T>(request);
    return request.responseMode === 'full' ? fullResponse : fullResponse.data;
  }

  async patch<T>(
    path: string,
    body: unknown,
    options: Omit<SharedHttpRequestOptions, 'path' | 'method' | 'body'> & {
      responseMode: 'full';
    },
  ): Promise<SharedHttpResponse<T>>;
  async patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<SharedHttpRequestOptions, 'path' | 'method' | 'body'> & {
      responseMode?: 'data';
    },
  ): Promise<T>;
  async patch<T>(
    path: string,
    body?: unknown,
    options: Omit<SharedHttpRequestOptions, 'path' | 'method' | 'body'> = {},
  ): Promise<T | SharedHttpResponse<T>> {
    const request: SharedHttpRequestOptions = { ...options, path, method: 'PATCH', body };
    const fullResponse = await this.executeRequest<T>(request);
    return request.responseMode === 'full' ? fullResponse : fullResponse.data;
  }

  async request<T>(
    request: SharedHttpRequestOptions & { responseMode: 'full' },
  ): Promise<SharedHttpResponse<T>>;
  async request<T>(
    request: SharedHttpRequestOptions & { responseMode?: 'data' },
  ): Promise<T>;
  /**
   * Most callers only need the response payload.
   * `responseMode: 'full'` is reserved for flows that must preserve upstream
   * status, headers and body across multiple transports.
   */
  async request<T>(request: SharedHttpRequestOptions): Promise<T | SharedHttpResponse<T>> {
    const fullResponse = await this.executeRequest<T>(request);
    return request.responseMode === 'full' ? fullResponse : fullResponse.data;
  }

  private async executeRequest<T>(request: SharedHttpRequestOptions): Promise<SharedHttpResponse<T>> {
    const incomingCorrelationId =
      request.headers?.['X-Correlation-Id'] ?? request.headers?.['x-correlation-id'];
    const correlationId =
      typeof incomingCorrelationId === 'string' && incomingCorrelationId.trim().length > 0
        ? incomingCorrelationId
        : this.createCorrelationId();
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
      return {
        statusCode: response.status,
        headers: this.normalizeHeaders(response.headers),
        data: response.data as T,
        correlationId,
      };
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
      const response = axiosError.response
        ? {
            statusCode: axiosError.response.status,
            headers: this.normalizeHeaders(axiosError.response.headers),
            data: details,
            correlationId,
          }
        : undefined;
      const mapped = new SharedHttpError(
        `HTTP request failed for ${this.options.serviceName}${path}`,
        status,
        axiosError.code,
        details,
        response,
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

  private normalizeHeaders(headers: AxiosResponse['headers'] | undefined): SharedHttpHeaders {
    if (!headers) {
      return {};
    }

    const normalized: SharedHttpHeaders = {};
    for (const [key, value] of Object.entries(headers)) {
      if (Array.isArray(value)) {
        normalized[key] = value.map((item) => String(item));
        continue;
      }

      if (value !== undefined && value !== null) {
        normalized[key] = String(value);
      }
    }

    return normalized;
  }
}

export function createSharedHttpClient(options: SharedHttpClientOptions): SharedHttpClient {
  return new SharedHttpClient(options);
}
