/**
 * E2E Test Setup - Global test environment initialization
 * 
 * This file runs before each test file and handles:
 * - Service health checks
 * - Global test utilities
 * - Error handling setup
 */

import * as request from 'supertest';
import { SERVICE_URLS, DEFAULT_TIMEOUTS } from './helpers';

// Global timeout for all tests
jest.setTimeout(DEFAULT_TIMEOUTS.test);

// Global test utilities
global.testUtils = {
  sleep: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
  retryAsync: async (fn: () => Promise<any>, retries: number = 3, delay: number = 1000) => {
    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (error) {
        if (i === retries - 1) throw error;
        await global.testUtils.sleep(delay);
        console.log(`⏳ Retrying... (${i + 1}/${retries})`);
      }
    }
  }
};

// Service health check
async function checkServiceHealth(serviceName: string, url: string): Promise<boolean> {
  try {
    const response = await request(url)
      .get('/health')
      .timeout(5000);
    
    const isHealthy = response.status === 200;
    console.log(`${isHealthy ? '✅' : '❌'} ${serviceName}: ${isHealthy ? 'HEALTHY' : 'UNHEALTHY'}`);
    return isHealthy;
  } catch (error) {
    console.log(`❌ ${serviceName}: CONNECTION FAILED - ${error.message}`);
    return false;
  }
}

// Global setup
beforeAll(async () => {
  console.log('\n🚀 Starting E2E Test Suite Setup...\n');
  
  // Check all services
  console.log('🔍 Checking service health...');
  const healthChecks = await Promise.allSettled([
    checkServiceHealth('Escrow Service', SERVICE_URLS.escrow),
    checkServiceHealth('Users Service', SERVICE_URLS.users),
    checkServiceHealth('Announcements Service', SERVICE_URLS.announcements),
    checkServiceHealth('Notifications Service', SERVICE_URLS.notifications),
  ]);
  
  const healthyServices = healthChecks.filter(
    (result, index) => result.status === 'fulfilled' && result.value
  ).length;
  
  console.log(`\n📊 Service Status: ${healthyServices}/4 services healthy\n`);
  
  if (healthyServices < 3) {
    console.error('❌ CRITICAL: Insufficient services available for e2e testing');
    console.error('📝 Required services: escrow, users, announcements');
    console.error('🔧 Please start the required dev servers and try again:');
    console.error('   pnpm dev:users');
    console.error('   pnpm dev:announcements');
    console.error('   pnpm dev:escrow');
    console.error('   pnpm dev:notifications (optional)');
    
    throw new Error('E2E tests require at least 3 services to be running');
  }
  
  console.log('✅ E2E Test Suite Ready!\n');
}, DEFAULT_TIMEOUTS.setup);

// Enhanced error logging
const originalConsoleError = console.error;
console.error = (...args) => {
  // Add timestamp and context to errors
  const timestamp = new Date().toISOString();
  originalConsoleError(`[${timestamp}] [E2E-ERROR]`, ...args);
};

// Unhandled promise rejection handling
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Promise Rejection in E2E test:', reason);
  console.error('Promise:', promise);
});

// Global type extensions
declare global {
  namespace NodeJS {
    interface Global {
      testUtils: {
        sleep: (ms: number) => Promise<void>;
        retryAsync: (fn: () => Promise<any>, retries?: number, delay?: number) => Promise<any>;
      };
    }
  }
}