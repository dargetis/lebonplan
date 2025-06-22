/**
 * Jest E2E Configuration for Multi-Service Integration Tests
 * 
 * This configuration is specifically for comprehensive e2e tests
 * that require multiple microservices running simultaneously
 */

module.exports = {
  displayName: 'E2E Multi-Service Tests',
  testEnvironment: 'node',
  
  // Test file patterns
  testMatch: [
    '<rootDir>/tests/e2e/**/*.e2e.spec.ts',
    '<rootDir>/tests/e2e/**/*.e2e.test.ts'
  ],
  
  // Ignore the legacy single-service e2e test
  testPathIgnorePatterns: [
    '<rootDir>/src/tests/',
    '<rootDir>/test/',
    '<rootDir>/node_modules/',
  ],
  
  // TypeScript transformation
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  
  // Module resolution
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  
  // Test setup
  setupFilesAfterEnv: [
    '<rootDir>/tests/e2e/setup.ts'
  ],
  
  // Timeouts and performance
  testTimeout: 120000, // 2 minutes per test
  maxWorkers: 1, // Sequential execution for e2e tests
  
  // Coverage (optional for e2e)
  collectCoverage: false,
  
  // Console output
  verbose: true,
  silent: false,
  
  // Retry configuration for flaky tests
  retry: 2,
  
  // Environment variables
  setupFiles: [
    '<rootDir>/tests/e2e/env.setup.js'
  ],
  
  // Global teardown
  globalTeardown: '<rootDir>/tests/e2e/teardown.ts',
  
  // Test reporter
  reporters: [
    'default',
    [
      'jest-html-reporter',
      {
        pageTitle: 'LeBonPlan E2E Test Results',
        outputPath: 'tests/e2e/reports/test-results.html',
        includeFailureMsg: true,
        includeSuiteFailure: true,
      }
    ]
  ],
};