import type { ServiceSeed } from './types';

export const API_ROOT = 'https://api.lebonplan.cm';
export const OPEN_MODE_KEY = 'api-home-open-mode';
export const THEME_KEY = 'api-home-theme';
export const SEARCH_PARAM_KEY = 'q';
export const REQUEST_TIMEOUT_MS = 5500;

export const SERVICE_SEEDS: ServiceSeed[] = [
  {
    id: 'api-home',
    name: 'API Home',
    description: 'Point d’entrée racine API et propriétaire de la configuration TLS.',
    icon: 'house',
    pathPrefix: '',
    fallbackHealthPath: '/health',
    fallbackDocsPath: null,
    staticCard: true,
  },
  {
    id: 'users-service',
    name: 'Users Service',
    description: 'Utilisateurs, auth, rôles et gestion des profils.',
    icon: 'users',
    pathPrefix: '/v1/users-service',
    fallbackHealthPath: '/health',
    fallbackDocsPath: '/docs',
  },
  {
    id: 'notifications-service',
    name: 'Notifications Service',
    description: 'Emails transactionnels, notifications et orchestration asynchrone.',
    icon: 'bell-ring',
    pathPrefix: '/v1/notifications-service',
    fallbackHealthPath: '/health',
    fallbackDocsPath: null,
  },
  {
    id: 'announcements-service',
    name: 'Announcements Service',
    description: 'Catalogue annonces, catégories, attributs et recherche.',
    icon: 'megaphone',
    pathPrefix: '/v1/announcements-service',
    fallbackHealthPath: '/health',
    fallbackDocsPath: '/docs',
  },
  {
    id: 'escrow-sales-service',
    name: 'Escrow Sales Service',
    description: 'Paniers, commandes séquestrées, négociation et conversation.',
    icon: 'shield-check',
    pathPrefix: '/v1/escrow-sales-service',
    fallbackHealthPath: '/status',
    fallbackDocsPath: '/docs',
  },
  {
    id: 'logistics-service',
    name: 'Logistics Service',
    description: 'Flux colis, livraisons, points relais et transporteurs.',
    icon: 'truck',
    pathPrefix: '/v1/logistics-service',
    fallbackHealthPath: '/status',
    fallbackDocsPath: '/docs',
  },
  {
    id: 'payments-service',
    name: 'Payments Service',
    description: 'Paiements mobiles, webhooks opérateurs et tarification.',
    icon: 'wallet-cards',
    pathPrefix: '/v1/payments-service',
    fallbackHealthPath: '/health',
    fallbackDocsPath: '/docs',
  },
];

