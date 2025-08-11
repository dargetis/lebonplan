import { Before, After, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../../../src/database/schema';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

setDefaultTimeout(30000);

let db: NodePgDatabase<typeof schema>;
let pool: Pool;

BeforeAll(async function () {
  console.log('🔧 Initializing logistics service tests...');
  
  // Initialize database connection
  const databaseUrl = process.env.POSTGRES_DATABASE_URL || 'postgresql://lebonplan:lebonplan@127.0.0.1:5432/lebonplan-logistics';
  
  try {
    pool = new Pool({
      connectionString: databaseUrl,
    });
    
    db = drizzle(pool, { schema });
    
    // Test the connection
    await pool.query('SELECT 1');
    console.log('✅ Test PostgreSQL database connected successfully');
    console.log('📄 Database URL:', databaseUrl.replace(/:[^:]*@/, ':***@'));
  } catch (error) {
    console.error('❌ Failed to connect to test PostgreSQL database:', error);
    throw error;
  }
});

AfterAll(async function () {
  console.log('🔧 Cleaning up logistics service tests...');
  if (pool) {
    await pool.end();
    console.log('✅ Test database disconnected');
  }
});

// Utility function to cleanup package data
async function cleanupPackageData() {
  try {
    // Delete packages (this will cascade to related data if needed)
    await db.delete(schema.packages);
    console.log('✅ Package data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up package data:', error);
    // Don't throw - let the test continue but warn
  }
}

// Utility function to cleanup delivery data
async function cleanupDeliveryData() {
  try {
    // Delete delivery steps first (due to foreign key constraints)
    await db.delete(schema.deliverySteps);
    // Delete deliveries
    await db.delete(schema.deliveries);
    console.log('✅ Delivery data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up delivery data:', error);
  }
}

// Clean up before critical tests that need clean state
Before({ tags: '@critical' }, async function () {
  console.log('🧹 Cleaning up before critical logistics test...');
  await cleanupPackageData();
});

// Clean up before package-related tests
Before({ tags: '@package' }, async function () {
  console.log('🧹 Cleaning up package data before test...');
  await cleanupPackageData();
});

// Clean up before qrcode-related tests
Before({ tags: '@qrcode' }, async function () {
  console.log('🧹 Cleaning up before QR code test...');
  await cleanupPackageData();
});

// Clean up before tracking-related tests
Before({ tags: '@tracking' }, async function () {
  console.log('🧹 Cleaning up before tracking test...');
  await cleanupPackageData();
});

// Clean up before delivery-related tests
Before({ tags: '@delivery' }, async function () {
  console.log('🧹 Cleaning up before delivery test...');
  await cleanupDeliveryData();
  await cleanupPackageData();
});

// Clean up before integration tests
Before({ tags: '@integration' }, async function () {
  console.log('🧹 Comprehensive cleanup before integration test...');
  
  try {
    await cleanupDeliveryData();
    await cleanupPackageData();
    console.log('✅ Comprehensive integration test cleanup completed');
  } catch (error) {
    console.error('❌ Failed to perform comprehensive cleanup:', error);
  }
});

After(async function (scenario) {
  if (scenario.result?.status === 'FAILED') {
    console.log(`❌ Logistics scenario failed: ${scenario.pickle?.name}`);
    
    // Log debug info for failed scenarios
    try {
      const packageCount = await db.select().from(schema.packages);
      console.log(`📊 Current packages count: ${packageCount.length}`);
    } catch (error) {
      console.log('ℹ️ Could not fetch package states for debugging');
    }
  }
});

// Export db instance for use in step definitions if needed
export { db };