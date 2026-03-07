const DEFAULT_GATEWAY_PORT = 3100;
const API_URL_PREFIX = (process.env.API_URL_PREFIX || '').replace(/^\/+|\/+$/g, '');

function normalizeBaseUrl(url, fallback) {
  return (url || fallback).replace(/\/+$/, '');
}

function normalizePrefix(prefix) {
  if (!prefix || prefix === '/') {
    return '';
  }
  return `/${prefix.replace(/^\/+|\/+$/g, '')}`;
}

function buildUpstream(baseUrl, prefix, fallbackBaseUrl) {
  const normalizedBase = normalizeBaseUrl(baseUrl, fallbackBaseUrl);
  const normalizedPrefix = normalizePrefix(prefix);
  return `${normalizedBase}${normalizedPrefix}`;
}

function buildInboundServicePrefix(serviceName) {
  const normalizedService = serviceName.replace(/^\/+|\/+$/g, '');
  return API_URL_PREFIX ? `/${API_URL_PREFIX}/${normalizedService}` : `/${normalizedService}`;
}

const DEFAULT_SERVICE_TARGETS = [
  {
    name: 'users-service',
    inboundPrefix: buildInboundServicePrefix('users-service'),
    target: buildUpstream(
      process.env.USERS_SERVICE_BASE_URL,
      process.env.USERS_SERVICE_URL_PREFIX,
      'http://localhost:3001',
    ),
    stripPrefix: true,
  },
  {
    name: 'notifications-service',
    inboundPrefix: buildInboundServicePrefix('notifications-service'),
    target: buildUpstream(
      process.env.NOTIFICATIONS_SERVICE_BASE_URL,
      process.env.NOTIFICATIONS_SERVICE_URL_PREFIX,
      'http://localhost:3002',
    ),
    stripPrefix: true,
  },
  {
    name: 'announcements-service',
    inboundPrefix: buildInboundServicePrefix('announcements-service'),
    target: buildUpstream(
      process.env.ANNOUNCEMENTS_SERVICE_BASE_URL,
      process.env.ANNOUNCEMENTS_SERVICE_URL_PREFIX,
      'http://localhost:3003',
    ),
    stripPrefix: true,
  },
  {
    name: 'announces-service',
    inboundPrefix: buildInboundServicePrefix('announces-service'),
    target: buildUpstream(
      process.env.ANNOUNCEMENTS_SERVICE_BASE_URL,
      process.env.ANNOUNCEMENTS_SERVICE_URL_PREFIX,
      'http://localhost:3003',
    ),
    stripPrefix: true,
  },
  {
    name: 'escrow-sales-service',
    inboundPrefix: buildInboundServicePrefix('escrow-sales-service'),
    target: buildUpstream(
      process.env.ESCROW_SALES_SERVICE_BASE_URL,
      process.env.ESCROW_SALES_SERVICE_URL_PREFIX,
      'http://localhost:3004',
    ),
    stripPrefix: true,
  },
  {
    name: 'logistics-service',
    inboundPrefix: buildInboundServicePrefix('logistics-service'),
    target: buildUpstream(
      process.env.LOGISTICS_SERVICE_BASE_URL,
      process.env.LOGISTICS_SERVICE_URL_PREFIX,
      'http://localhost:3005',
    ),
    stripPrefix: true,
  },
  {
    name: 'payments-service',
    inboundPrefix: buildInboundServicePrefix('payments-service'),
    target: buildUpstream(
      process.env.PAYMENTS_SERVICE_BASE_URL,
      process.env.PAYMENTS_SERVICE_URL_PREFIX,
      'http://localhost:3006',
    ),
    stripPrefix: true,
  },
  {
    name: 'contacts',
    inboundPrefix: buildInboundServicePrefix('contacts'),
    target: buildUpstream(
      process.env.CONTACTS_SERVICE_BASE_URL,
      process.env.CONTACTS_SERVICE_URL_PREFIX,
      'http://localhost:3002',
    ),
    stripPrefix: false,
  },
];

module.exports = {
  DEFAULT_GATEWAY_PORT,
  DEFAULT_SERVICE_TARGETS,
  API_URL_PREFIX,
};
