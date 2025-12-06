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
// RELAY POINT BY ID - CLEANUP & SEED FUNCTIONS
// =============================================================================

// Variables globales pour stocker les IDs de test
let relayPointFullId: string;
let relayPointMinimalId: string;

async function cleanupRelayPointByIdData() {
  try {
    if (relayPointFullId) {
      await db.delete(schema.relayPoints).where(eq(schema.relayPoints.id, relayPointFullId));
    }
    if (relayPointMinimalId) {
      await db.delete(schema.relayPoints).where(eq(schema.relayPoints.id, relayPointMinimalId));
    }
    console.log('✅ Relay point by-id data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up relay point by-id data:', error);
  }
}

async function seedRelayPointsForByIdTests() {
  console.log('🎯 Seeding relay points for by-id tests...');

  // Générer des IDs uniques pour cette session de test
  relayPointFullId = uuidv4();
  relayPointMinimalId = uuidv4();

  // Clean d'abord les données existantes
  await cleanupRelayPointByIdData();

  try {
    // Seed: Point relais avec tous les champs optionnels remplis
    await db.insert(schema.relayPoints).values({
      id: relayPointFullId,
      representantId: 'representant-full-123',
      name: 'Point Relais Complet',
      address: '123 Avenue des Champs-Élysées, 75008 Paris',
      city: 'Paris',
      latitude: '48.8566000',
      longitude: '2.3522000',
      capacityWeightGrams: 15000,
      capacityHeightCm: 50,
      capacityWidthCm: 40,
      contactPerson: 'Jean Dupont',
      contactPhone: '+33123456789',
      contactEmail: 'jean.dupont@example.com',
      status: 'active',
      openingHours: 'Lun-Ven: 9h-18h, Sam: 9h-12h',
      specialInstructions: 'Entrée par l\'arrière du bâtiment'
    });

    // Seed: Point relais avec champs minimaux (optionnels = undefined)
    await db.insert(schema.relayPoints).values({
      id: relayPointMinimalId,
      representantId: 'representant-minimal-456',
      name: 'Point Relais Minimal',
      address: '456 Rue de la Paix, 75001 Paris',
      city: 'Paris',
      latitude: '48.8606',
      longitude: '2.3376',
      capacityWeightGrams: 8000,
      capacityHeightCm: 30,
      capacityWidthCm: 25,
      status: 'active'
    });

    console.log('✅ Relay points seeded successfully:', {
      relayPointFullId,
      relayPointMinimalId
    });

  } catch (error) {
    console.error('❌ Failed to seed relay points for @relay-point-by-id:', error);
    throw error;
  }
}

// =============================================================================
// HOOKS POUR RELAY POINT BY ID
// =============================================================================

// Hook pour les tests de relay points par ID
Before({ tags: '@relay-point-by-id' }, async function () {
  await seedRelayPointsForByIdTests();

  // Stocker les IDs dans this.testData pour les steps
  this.testData = {
    ...this.testData,
    relayPointFullId,
    relayPointMinimalId
  };
});