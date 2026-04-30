import { API_ROOT, REQUEST_TIMEOUT_MS } from './constants';
import type { ServiceCardData, ServiceHomePayload, ServiceSeed } from './types';
import { getEndpointUrl, normalizePath, withTimeout } from './utils';

export const fetchServiceCard = async (seed: ServiceSeed): Promise<ServiceCardData> => {
  if (seed.staticCard) {
    const homeUrl = `${API_ROOT}${seed.pathPrefix || ''}`;
    const healthPath = seed.fallbackHealthPath;
    const healthUrl = `${API_ROOT}${healthPath}`;
    let healthState: ServiceCardData['healthState'] = 'healthy';
    try {
      const healthResponse = await withTimeout(healthUrl, REQUEST_TIMEOUT_MS);
      if (!healthResponse.ok) {
        healthState = healthResponse.status < 500 ? 'degraded' : 'offline';
      }
    } catch {
      healthState = 'offline';
    }
    return {
      id: seed.id,
      name: seed.name,
      description: seed.description,
      icon: seed.icon,
      version: '1.0.0',
      date: new Date().toISOString(),
      homeUrl,
      healthPath,
      healthUrl,
      docsPath: null,
      docsUrl: null,
      healthState,
    };
  }

  const homeUrl = `${API_ROOT}${seed.pathPrefix || ''}`;

  try {
    const homeResponse = await withTimeout(homeUrl, REQUEST_TIMEOUT_MS);
    if (!homeResponse.ok) {
      throw new Error(`home HTTP ${homeResponse.status}`);
    }

    const payload = (await homeResponse.json()) as ServiceHomePayload;
    const resolvedHomeUrl = getEndpointUrl(payload.serviceUrl ?? payload.url) ?? homeUrl;
    const healthPath = normalizePath(payload.healthEndpoint ?? payload.health) ?? seed.fallbackHealthPath;
    const docsPath = normalizePath(payload.docsEndpoint ?? payload.docs) ?? seed.fallbackDocsPath;
    const healthUrl = getEndpointUrl(healthPath) ?? `${resolvedHomeUrl}${seed.fallbackHealthPath}`;
    const docsUrl = getEndpointUrl(docsPath);

    let healthState: ServiceCardData['healthState'] = 'healthy';
    if (healthUrl) {
      try {
        const healthResponse = await withTimeout(healthUrl, REQUEST_TIMEOUT_MS);
        if (!healthResponse.ok) {
          healthState = healthResponse.status < 500 ? 'degraded' : 'offline';
        }
      } catch {
        healthState = 'offline';
      }
    }

    return {
      id: payload.id ?? payload.service ?? seed.id,
      name: payload.name ?? payload.serviceName ?? seed.name,
      description: payload.description ?? seed.description,
      icon: seed.icon,
      version: payload.version ?? 'n/a',
      date: payload.date ?? payload.serverDate ?? new Date().toISOString(),
      homeUrl: resolvedHomeUrl,
      healthPath,
      healthUrl,
      docsPath: docsPath ?? null,
      docsUrl,
      healthState,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unreachable';
    const fallbackHealthUrl = `${API_ROOT}${seed.pathPrefix}${seed.fallbackHealthPath}`;
    const fallbackDocsUrl = seed.fallbackDocsPath
      ? `${API_ROOT}${seed.pathPrefix}${seed.fallbackDocsPath}`
      : null;

    return {
      id: seed.id,
      name: seed.name,
      description: `${seed.description} (indisponible: ${message})`,
      icon: seed.icon,
      version: 'n/a',
      date: new Date().toISOString(),
      homeUrl,
      healthPath: seed.fallbackHealthPath,
      healthUrl: fallbackHealthUrl,
      docsPath: seed.fallbackDocsPath,
      docsUrl: fallbackDocsUrl,
      healthState: 'offline',
      error: message,
    };
  }
};

