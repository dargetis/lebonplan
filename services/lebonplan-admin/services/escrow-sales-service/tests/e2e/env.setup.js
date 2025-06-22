/**
 * Environment Setup for E2E Tests
 * 
 * Configure environment variables and test settings
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'error'; // Reduce noise during tests

// Service URLs (can be overridden by environment)
process.env.E2E_ESCROW_URL = process.env.E2E_ESCROW_URL || 'http://localhost:3004';
process.env.E2E_USERS_URL = process.env.E2E_USERS_URL || 'http://localhost:3001';
process.env.E2E_ANNOUNCEMENTS_URL = process.env.E2E_ANNOUNCEMENTS_URL || 'http://localhost:3002';
process.env.E2E_NOTIFICATIONS_URL = process.env.E2E_NOTIFICATIONS_URL || 'http://localhost:3003';
process.env.E2E_API_GATEWAY_URL = process.env.E2E_API_GATEWAY_URL || 'http://localhost:3000';

// Test configuration
process.env.E2E_TEST_TIMEOUT = process.env.E2E_TEST_TIMEOUT || '120000';
process.env.E2E_CLEANUP_ON_FAILURE = process.env.E2E_CLEANUP_ON_FAILURE || 'true';
process.env.E2E_VERBOSE = process.env.E2E_VERBOSE || 'true';

console.log('🔧 E2E Environment configured:');
console.log(`  - Escrow Service: ${process.env.E2E_ESCROW_URL}`);
console.log(`  - Users Service: ${process.env.E2E_USERS_URL}`);
console.log(`  - Announcements Service: ${process.env.E2E_ANNOUNCEMENTS_URL}`);
console.log(`  - Notifications Service: ${process.env.E2E_NOTIFICATIONS_URL}`);
console.log(`  - Test Timeout: ${process.env.E2E_TEST_TIMEOUT}ms`);
console.log('');