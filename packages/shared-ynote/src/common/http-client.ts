import axios, { AxiosInstance } from 'axios';
import { YNoteConfig, YNoteError, YNoteException, YNoteClientOptions } from './types';

export class HttpClient {
  private readonly config: YNoteConfig;
  private readonly options: Required<YNoteClientOptions>;
  private readonly api: AxiosInstance;
  private readonly enableLogging: boolean;
  protected readonly correlationId: string;

  constructor(config: YNoteConfig, clientOptions: YNoteClientOptions = {}) {
    this.config = config;
    this.options = {
      timeout: clientOptions.timeout || 30000,
      retries: clientOptions.retries || 3,
      retryDelay: clientOptions.retryDelay || 1000,
      enableLogging: clientOptions.enableLogging || false,
      correlationId: clientOptions.correlationId || this.generateCorrelationId()
    };
    this.enableLogging = this.options.enableLogging;
    this.correlationId = this.options.correlationId;

    // Créer l'instance Axios avec baseURL par défaut
    this.api = axios.create({
      baseURL: config.apiUrl,
      timeout: this.options.timeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
  }

  private generateCorrelationId(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  private log(level: 'info' | 'error', message: string, data?: any): void {
    if (!this.enableLogging) return;

    const logData = {
      correlationId: this.correlationId,
      ...data
    };

    if (level === 'error') {
      console.error(`[HTTP-${this.correlationId}] ${message}`, logData);
    } else {
      console.log(`[HTTP-${this.correlationId}] ${message}`, logData);
    }
  }

  private maskSensitiveData(data: any): any {
    if (!data || typeof data !== 'object') return data;

    const masked = { ...data };

    // Mask headers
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

    // Mask sensitive payload fields
    if (masked.pin) masked.pin = '***masked***';
    if (masked.payToken) masked.payToken = '***masked***';
    if (masked.access_token) masked.access_token = '***masked***';
    if (masked.customersecret) masked.customersecret = '***masked***';
    if (masked.data?.payToken) masked.data = { ...masked.data, payToken: '***masked***' };

    return masked;
  }

  async post<T = any>(endpoint: string, payload: any, headers: Record<string, string> = {}, baseUrl?: string): Promise<T> {
    const url = baseUrl ? `${baseUrl}${endpoint}` : endpoint; // Si baseUrl fournie, ignorer this.api.baseURL
    const startTime = Date.now();

    this.log('info', 'HTTP POST Request', this.maskSensitiveData({
      url: baseUrl ? url : `${this.config.apiUrl}${endpoint}`,
      endpoint,
      headers,
      payload
    }));

    return this.executeWithRetry(async () => {
      const response = await this.api.post<T>(url, payload, {
        headers: {
          ...headers
        }
      });

      this.log('info', 'HTTP POST Response', {
        url: baseUrl ? url : `${this.config.apiUrl}${endpoint}`,
        duration: `${Date.now() - startTime}ms`,
        response: this.maskSensitiveData(response.data)
      });

      return response.data;
    });
  }


  async get<T = any>(endpoint: string, headers: Record<string, string> = {}, baseUrl?: string): Promise<T> {
    const url = baseUrl ? `${baseUrl}${endpoint}` : endpoint; // Si baseUrl fournie, ignorer this.api.baseURL
    const startTime = Date.now();

    this.log('info', 'HTTP GET Request', this.maskSensitiveData({
      url: baseUrl ? url : `${this.config.apiUrl}${endpoint}`,
      endpoint,
      headers
    }));

    return this.executeWithRetry(async () => {
      const response = await this.api.get<T>(url, {
        headers: {
          ...headers
        }
      });

      this.log('info', 'HTTP GET Response', {
        url: baseUrl ? url : `${this.config.apiUrl}${endpoint}`,
        duration: `${Date.now() - startTime}ms`,
        response: this.maskSensitiveData(response.data)
      });

      return response.data;
    });
  }

  private async executeWithRetry<T>(requestFn: () => Promise<T>): Promise<T> {
    let lastError: any;

    for (let attempt = 1; attempt <= this.options.retries; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error;

        if (this.shouldRetry(error, attempt)) {
          await this.delay(this.options.retryDelay * attempt);
          continue;
        }

        break;
      }
    }

    // Log des détails de l'erreur HTTP avant transformation (Axios)
    this.log('error', 'HTTP Request Failed', {
      statusCode: lastError?.response?.status,
      message: lastError?.message,
      responseBody: lastError?.response?.data,
      responseHeaders: lastError?.response?.headers,
      requestConfig: lastError?.config ? this.maskSensitiveData({
        method: lastError.config.method,
        url: lastError.config.url,
        headers: lastError.config.headers
      }) : undefined
    });

    throw this.transformError(lastError);
  }

  private shouldRetry(error: any, attempt: number): boolean {
    if (attempt >= this.options.retries) {
      return false;
    }

    // Axios error handling
    if (error.response) {
      const statusCode = error.response.status;
      return statusCode >= 500 && statusCode < 600;
    }

    // Network errors (no response)
    if (error.code === 'ECONNRESET' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ENOTFOUND') {
      return true;
    }


    return false;
  }

  private transformError(error: any): YNoteException {
    // Axios error handling
    if (error.response) {
      const statusCode = error.response.status;
      const ynoteError: YNoteError = {
        code: `HTTP_${statusCode}`,
        message: error.response.data?.message || error.message,
        details: error.response.data,
        statusCode: statusCode
      };
      return new YNoteException(ynoteError);
    }


    if (error.code === 'ETIMEDOUT') {
      const ynoteError: YNoteError = {
        code: 'TIMEOUT',
        message: 'Request timeout'
      };
      return new YNoteException(ynoteError);
    }

    const ynoteError: YNoteError = {
      code: 'UNKNOWN_ERROR',
      message: error.message || 'Unknown error occurred',
      details: error
    };
    return new YNoteException(ynoteError);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  protected createAuthHeaders(): Record<string, string> {
    // Basic auth avec clientId:clientSecret
    const credentials = `${this.config.clientId}:${this.config.clientSecret}`;
    const encoded = Buffer.from(credentials).toString('base64');

    return {
      'Authorization': `Basic ${encoded}`
    };
  }

  protected createBearerAuthHeaders(token: string): Record<string, string> {
    return {
      'Authorization': `Bearer ${token}`
    };
  }
}