import * as request from 'request-promise-native';
import { YNoteConfig, YNoteError, YNoteException, YNoteClientOptions } from './types';

export class HttpClient {
  private readonly config: YNoteConfig;
  private readonly options: Required<YNoteClientOptions>;

  constructor(config: YNoteConfig, clientOptions: YNoteClientOptions = {}) {
    this.config = config;
    this.options = {
      timeout: clientOptions.timeout || 30000,
      retries: clientOptions.retries || 3,
      retryDelay: clientOptions.retryDelay || 1000
    };
  }

  async post<T = any>(endpoint: string, payload: any, headers: Record<string, string> = {}): Promise<T> {
    const url = `${this.config.apiUrl}${endpoint}`;
    
    const requestOptions = {
      method: 'POST',
      url: url,
      body: payload,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...headers
      },
      json: true,
      timeout: this.options.timeout,
      resolveWithFullResponse: false
    };

    return this.executeWithRetry(() => request.default(requestOptions));
  }

  async get<T = any>(endpoint: string, headers: Record<string, string> = {}): Promise<T> {
    const url = `${this.config.apiUrl}${endpoint}`;
    
    const requestOptions = {
      method: 'GET',
      url: url,
      headers: {
        'Accept': 'application/json',
        ...headers
      },
      json: true,
      timeout: this.options.timeout,
      resolveWithFullResponse: false
    };

    return this.executeWithRetry(() => request.default(requestOptions));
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

    throw this.transformError(lastError);
  }

  private shouldRetry(error: any, attempt: number): boolean {
    if (attempt >= this.options.retries) {
      return false;
    }

    // Retry sur les erreurs réseau et timeouts
    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET') {
      return true;
    }

    // Retry sur les erreurs serveur 5xx
    if (error.statusCode && error.statusCode >= 500) {
      return true;
    }

    return false;
  }

  private transformError(error: any): YNoteException {
    if (error.statusCode) {
      const ynoteError: YNoteError = {
        code: `HTTP_${error.statusCode}`,
        message: error.response?.body?.message || error.message,
        details: error.response?.body,
        statusCode: error.statusCode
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
    // Basic auth avec customerKey:customerSecret
    const credentials = `${this.config.customerKey}:${this.config.customerSecret}`;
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