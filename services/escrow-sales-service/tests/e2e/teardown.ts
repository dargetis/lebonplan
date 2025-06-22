/**
 * E2E Test Global Teardown
 * 
 * Runs after all tests complete to clean up resources
 */

import { AuthHelper, TestDataHelper } from './helpers';

export default async function globalTeardown() {
  console.log('\n🧹 Starting E2E Test Suite Cleanup...\n');
  
  try {
    // Cleanup test users
    await AuthHelper.cleanup();
    
    // Cleanup test data
    await TestDataHelper.cleanup();
    
    console.log('✅ E2E Test Suite Cleanup Completed\n');
  } catch (error) {
    console.error('❌ Error during E2E cleanup:', error);
    // Don't throw - cleanup errors shouldn't fail the test suite
  }
}