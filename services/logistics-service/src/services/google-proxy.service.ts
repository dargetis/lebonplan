import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import {
  createSharedHttpClient,
  HttpMethod,
  SharedHttpClient,
  SharedHttpError,
} from '@lebonplan/shared-http';
import { LoggerService } from '@lebonplan/shared-logging';
import { ConfigHierarchyService } from './config-hierarchy.service';

type GoogleServiceName = 'places' | 'maps';

type ForwardGoogleRequestOptions = {
  service: GoogleServiceName;
  path: string;
  method: HttpMethod;
  query?: Record<string, unknown>;
  body?: unknown;
  headers?: Record<string, unknown>;
};

@Injectable()
export class GoogleProxyService {
  private readonly autocompleteCacheTtlMs = 60_000;
  private readonly autocompleteCache = new Map<string, { expiresAt: number; value: unknown }>();
  private readonly placesClient: SharedHttpClient;
  private readonly mapsClient: SharedHttpClient;

  constructor(
    private readonly configHierarchyService: ConfigHierarchyService,
    private readonly logger: LoggerService,
  ) {
    this.placesClient = createSharedHttpClient({
      serviceName: 'logistics-service-google-places',
      baseUrl: 'https://places.googleapis.com',
      timeoutMs: 10000,
      logger: this.logger,
    });

    this.mapsClient = createSharedHttpClient({
      serviceName: 'logistics-service-google-maps',
      baseUrl: 'https://maps.googleapis.com',
      timeoutMs: 10000,
      logger: this.logger,
    });
  }

  async forwardRequest({
    service,
    path,
    method,
    query,
    body,
    headers,
  }: ForwardGoogleRequestOptions): Promise<unknown> {
    const normalizedPath = this.normalizePath(path);
    const apiKey = await this.configHierarchyService.get<string>('GOOGLE_MAPS_API_KEY');

    if (!apiKey?.trim() || apiKey === 'YOUR_GOOGLE_MAPS_API_KEY_HERE') {
      throw new HttpException(
        'Google Maps API key is not configured in logistics-service settings.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const client = service === 'places' ? this.placesClient : this.mapsClient;
    const requestHeaders = this.buildForwardHeaders(service, normalizedPath, headers, apiKey);
    const requestQuery = this.buildForwardQuery(service, query, apiKey);
    const cacheKey = this.shouldCacheAutocomplete(service, normalizedPath, method)
      ? this.buildCacheKey(method, normalizedPath, requestQuery, body)
      : null;

    if (cacheKey) {
      const cached = this.autocompleteCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.value;
      }
      if (cached) {
        this.autocompleteCache.delete(cacheKey);
      }
    }

    this.logger.debug('Forwarding Google proxy request', {
      service,
      method,
      path: normalizedPath,
    });

    try {
      const response = await client.request<unknown>({
        path: normalizedPath,
        method,
        query: requestQuery,
        body,
        headers: requestHeaders,
      });

      if (cacheKey) {
        this.autocompleteCache.set(cacheKey, {
          expiresAt: Date.now() + this.autocompleteCacheTtlMs,
          value: response,
        });
      }

      return response;
    } catch (error) {
      if (error instanceof SharedHttpError) {
        throw new HttpException(
          error.details ?? error.message,
          error.status ?? HttpStatus.BAD_GATEWAY,
        );
      }

      throw new HttpException(
        'Google proxy request failed.',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  private buildForwardHeaders(
    service: GoogleServiceName,
    path: string,
    sourceHeaders: Record<string, unknown> | undefined,
    apiKey: string,
  ): Record<string, string> {
    const headers: Record<string, string> = {};
    const contentType = this.readHeader(sourceHeaders, 'content-type');
    const fieldMask = this.readHeader(sourceHeaders, 'x-goog-fieldmask');
    const acceptLanguage = this.readHeader(sourceHeaders, 'accept-language');

    if (contentType) {
      headers['Content-Type'] = contentType;
    }

    if (acceptLanguage) {
      headers['Accept-Language'] = acceptLanguage;
    }

    if (service === 'places') {
      headers['X-Goog-Api-Key'] = apiKey;
      if (fieldMask) {
        headers['X-Goog-FieldMask'] = fieldMask;
      } else if (this.shouldUseDefaultPlaceDetailsFieldMask(path)) {
        headers['X-Goog-FieldMask'] = 'id,formattedAddress,addressComponents,location';
      }
    }

    return headers;
  }

  private buildForwardQuery(
    service: GoogleServiceName,
    sourceQuery: Record<string, unknown> | undefined,
    apiKey: string,
  ): Record<string, string | number | boolean | null | undefined> | undefined {
    const query = this.normalizeQuery(sourceQuery);

    if (service === 'maps') {
      return {
        ...query,
        key: apiKey,
      };
    }

    return query;
  }

  private normalizePath(path: string): string {
    return `/${path.replace(/^\/+/, '')}`;
  }

  private shouldUseDefaultPlaceDetailsFieldMask(path: string): boolean {
    return path.startsWith('/v1/places/') && !path.includes(':');
  }

  private shouldCacheAutocomplete(service: GoogleServiceName, path: string, method: HttpMethod): boolean {
    return service === 'places' && method === 'POST' && path === '/v1/places:autocomplete';
  }

  private buildCacheKey(
    method: HttpMethod,
    path: string,
    query: Record<string, unknown> | undefined,
    body: unknown,
  ): string {
    return `${method} ${path} ${this.stableStringify(query ?? {})} ${this.stableStringify(body ?? {})}`;
  }

  private stableStringify(value: unknown): string {
    if (Array.isArray(value)) {
      return `[${value.map((item) => this.stableStringify(item)).join(',')}]`;
    }

    if (value && typeof value === 'object') {
      return `{${Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => `${JSON.stringify(key)}:${this.stableStringify(entry)}`)
        .join(',')}}`;
    }

    return JSON.stringify(value);
  }

  private normalizeQuery(
    sourceQuery: Record<string, unknown> | undefined,
  ): Record<string, string | number | boolean | null | undefined> | undefined {
    if (!sourceQuery) {
      return undefined;
    }

    return Object.fromEntries(
      Object.entries(sourceQuery).map(([key, value]) => {
        if (Array.isArray(value)) {
          return [key, value[0] ?? undefined];
        }

        return [key, value as string | number | boolean | null | undefined];
      }),
    );
  }

  private readHeader(
    sourceHeaders: Record<string, unknown> | undefined,
    key: string,
  ): string | undefined {
    const value = sourceHeaders?.[key] ?? sourceHeaders?.[key.toLowerCase()];

    if (Array.isArray(value)) {
      return typeof value[0] === 'string' ? value[0] : undefined;
    }

    return typeof value === 'string' && value.trim() ? value : undefined;
  }
}
