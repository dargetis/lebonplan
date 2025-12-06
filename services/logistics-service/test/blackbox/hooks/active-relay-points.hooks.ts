import { Before, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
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
// ACTIVE RELAY POINTS - CLEANUP & SEED FUNCTIONS
// =============================================================================

async function cleanupRelayPointData() {
  try {
    await db.delete(schema.relayPoints);
    console.log('✅ Relay point data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up relay point data:', error);
  }
}

/**
 * Hook spécialisé pour les tests de relay points actifs
 * Seed des données avec des capacités variées pour tester le filtrage
 */
async function seedRelayPointsForActiveTests() {
  console.log('🧹 Seeding relay points for active tests...');
  
  // Clean d'abord les données existantes
  await cleanupRelayPointData();
  
  // Seed avec des points relais de capacités variées pour tester le filtrage
  const insertedRelayPoints = await db.insert(schema.relayPoints).values([
    {
      representantId: '8', // relay_point_representative1
      name: 'Petit Point Relais',
      address: '10 Rue des Petits, 75001 Paris',
      city: 'Paris',
      latitude: '48.8566',
      longitude: '2.3522',
      capacityWeightGrams: 5000,  // 5kg - petit colis
      capacityHeightCm: 25,       // 25cm
      capacityWidthCm: 20,        // 20cm
      contactPerson: 'Marie Dupont',
      contactPhone: '01 23 45 67 89',
      status: 'active'
    },
    {
      representantId: '8',
      name: 'Moyen Point Relais',
      address: '20 Avenue du Centre, 75010 Paris',
      city: 'Paris',
      latitude: '48.8700',
      longitude: '2.3600',
      capacityWeightGrams: 15000, // 15kg - moyen colis
      capacityHeightCm: 40,       // 40cm
      capacityWidthCm: 30,        // 30cm
      contactPerson: 'Jean Martin',
      contactPhone: '01 98 76 54 32',
      status: 'active'
    },
    {
      representantId: '1', // Admin user
      name: 'Grand Point Relais',
      address: '30 Boulevard Large, 69001 Lyon',
      city: 'Lyon',
      latitude: '45.7640',
      longitude: '4.8357',
      capacityWeightGrams: 30000, // 30kg - seul compatible avec gros colis
      capacityHeightCm: 60,       // 60cm - seul compatible avec gros colis
      capacityWidthCm: 60,        // 60cm - seul compatible avec gros colis
      contactPerson: 'Sophie Legrand',
      status: 'active'
    },
    {
      representantId: '1',
      name: 'Point Relais en Maintenance',
      address: '40 Rue de la Maintenance, 75015 Paris',
      city: 'Paris',
      latitude: '48.8406',
      longitude: '2.2986',
      capacityWeightGrams: 20000,
      capacityHeightCm: 50,
      capacityWidthCm: 50,
      contactPerson: 'Pierre Maintenance',
      status: 'maintenance' // Statut non-actif pour tester le filtrage
    },
    {
      representantId: '8',
      name: 'Point Relais Plein',
      address: '50 Place du Plein, 75020 Paris',
      city: 'Paris',
      latitude: '48.8606',
      longitude: '2.4006',
      capacityWeightGrams: 25000,
      capacityHeightCm: 55,
      capacityWidthCm: 55,
      contactPerson: 'Marie Pleine',
      status: 'full' // Statut non-actif pour tester le filtrage
    }
  ]).returning();
  
  console.log(`✅ Seeded ${insertedRelayPoints.length} relay points for active tests`);
  return insertedRelayPoints;
}

// =============================================================================
// HOOKS POUR ACTIVE RELAY POINTS
// =============================================================================

// Hook pour les tests de relay points actifs
Before({ tags: '@relay-point-active' }, async function () {
  await seedRelayPointsForActiveTests();
});