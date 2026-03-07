export type OpenMode = 'tab' | 'modal';
export type AppTheme = 'light' | 'dark';
export type EndpointKind = 'home' | 'health' | 'docs';

export interface ServiceSeed {
  id: string;
  name: string;
  description: string;
  icon: string;
  pathPrefix: string;
  fallbackHealthPath: string;
  fallbackDocsPath: string | null;
  staticCard?: boolean;
}

export interface ServiceCardData {
  id: string;
  name: string;
  description: string;
  icon: string;
  version: string;
  date: string;
  homeUrl: string;
  healthPath: string | null;
  healthUrl: string | null;
  docsPath: string | null;
  docsUrl: string | null;
  healthState: 'healthy' | 'degraded' | 'offline';
  error?: string;
}

export interface ServiceHomePayload {
  id?: string;
  name?: string;
  description?: string;
  service?: string;
  serviceName?: string;
  version?: string;
  date?: string;
  serverDate?: string;
  url?: string;
  serviceUrl?: string;
  health?: string;
  healthEndpoint?: string;
  docs?: string;
  docsEndpoint?: string | null;
}
