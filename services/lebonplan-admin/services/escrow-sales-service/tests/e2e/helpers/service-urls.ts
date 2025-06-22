/**
 * Service URLs Configuration for E2E Tests
 * 
 * Configure all microservice URLs for cross-service integration testing
 */

export interface ServiceUrls {
  escrow: string;
  users: string;
  announcements: string;
  notifications: string;
  apiGateway?: string;
}

export const SERVICE_URLS: ServiceUrls = {
  escrow: process.env.E2E_ESCROW_URL || 'http://localhost:3004',
  users: process.env.E2E_USERS_URL || 'http://localhost:3001',
  announcements: process.env.E2E_ANNOUNCEMENTS_URL || 'http://localhost:3002',
  notifications: process.env.E2E_NOTIFICATIONS_URL || 'http://localhost:3003',
  apiGateway: process.env.E2E_API_GATEWAY_URL || 'http://localhost:3000',
};

export const DEFAULT_TIMEOUTS = {
  request: 10000,
  test: 60000,
  setup: 30000,
};

export const TEST_CONFIG = {
  retries: 2,
  verbose: true,
  cleanupOnFailure: true,
  parallelServices: true,
};