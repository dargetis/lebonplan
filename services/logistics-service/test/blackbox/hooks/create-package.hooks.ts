import { Before, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { Pool } from 'pg';
import * as schema from '../../../src/database/schema';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { v4 as uuidv4 } from 'uuid';

setDefaultTimeout(30000);

let db: NodePgDatabase<typeof schema>;
let pool: Pool;

BeforeAll(async function () {
  console.log('🔧 Initializing logistics service tests...');
  
  // Initialize database connection
  const databaseUrl = process.env.POSTGRES_DATABASE_URL || 'postgresql://lebonplan:lebonplan@127.0.0.1:5432/lebonplan-logistics';
  
  try {
    console.log('🔧 HOOKS: Connecting to database:', databaseUrl.replace(/:[^:]*@/, ':***@'));
    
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

// =============================================================================
// PACKAGE CREATE - CLEANUP & SEED FUNCTIONS
// =============================================================================

// Variables globales pour stocker les IDs de test
let finalRelayPointId: string;

async function cleanupPackageCreateData() {
  try {
    // Clean up in reverse order of dependencies
    await db.delete(schema.deliverySteps);
    await db.delete(schema.deliveries);
    await db.delete(schema.packages);
    
    if (finalRelayPointId) {
      await db.delete(schema.relayPoints).where(eq(schema.relayPoints.id, finalRelayPointId));
    }
    
    console.log('✅ Package create data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up package create data:', error);
  }
}

async function seedRelayPointsForPackageCreateTests() {
  console.log('🎯 Seeding relay points for package create tests...');
  
  // Générer des IDs uniques pour cette session de test
  finalRelayPointId = uuidv4();
  
  // Clean d'abord les données existantes
  await cleanupPackageCreateData();
  
  try {
    // Seed: Point relais final pour les tests de création de package
    await db.insert(schema.relayPoints).values({
      id: finalRelayPointId,
      representantId: '8', // relay_point_representative1
      name: 'Point Relais Final Test',
      address: '123 Rue Test Package, Douala',
      city: 'Douala',
      latitude: '4.0511000',
      longitude: '-9.7679000',
      capacityWeightGrams: 30000,
      capacityHeightCm: 50,
      capacityWidthCm: 40,
      contactPerson: 'Test Manager',
      contactPhone: '+237600000001',
      contactEmail: 'final@test-package.com',
      status: 'active'
    });

    console.log('✅ Relay points seeded successfully for package create:', {
      finalRelayPointId
    });

  } catch (error) {
    console.error('❌ Failed to seed relay points for @package-create:', error);
    throw error;
  }
}

// =============================================================================
// HOOKS POUR PACKAGE CREATE
// =============================================================================

// Hook pour les tests de création de packages
Before({ tags: '@package-create' }, async function () {
  await seedRelayPointsForPackageCreateTests();
  
  // Stocker les IDs dans this.testData pour les steps
  this.testData = {
    ...this.testData,
    finalRelayPointId
  };
});