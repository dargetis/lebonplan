import { Before, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../../../src/database/schema';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

setDefaultTimeout(30000);

let db: NodePgDatabase<typeof schema>;
let pool: Pool;

BeforeAll(async function () {
  console.log('🔧 Initializing relay point search tests...');
  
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
    console.log('✅ Search test PostgreSQL database connected successfully');
  } catch (error) {
    console.error('❌ Failed to connect to search test PostgreSQL database:', error);
    throw error;
  }
});

AfterAll(async function () {
  console.log('🔧 Cleaning up relay point search tests...');
  if (pool) {
    await pool.end();
    console.log('✅ Search test database disconnected');
  }
});

// =============================================================================
// SEARCH RELAY POINTS - CLEANUP & SEED FUNCTIONS
// =============================================================================

async function cleanupRelayPointData() {
  try {
    await db.delete(schema.relayPoints);
    console.log('✅ Relay point data cleaned for search tests');
  } catch (error) {
    console.error('❌ Failed to clean up relay point data:', error);
  }
}

/**
 * Hook spécialisé pour les tests de recherche de points relais
 * Seed des données géographiquement variées pour tester les différents modes de recherche
 */
async function seedRelayPointsForSearchTests() {
  console.log('🧹 Seeding relay points for search tests...');
  
  // Clean d'abord les données existantes
  await cleanupRelayPointData();
  
  // Seed avec des points relais géographiquement variés
  const insertedRelayPoints = await db.insert(schema.relayPoints).values([
    // Points relais parisiens pour les tests de recherche par ville
    {
      representantId: '8', // relay_point_representative1
      name: 'Point Relais République Paris',
      address: '15 Place de la République, 75011 Paris',
      city: 'Paris',
      latitude: '48.8676',
      longitude: '2.3639',
      capacityWeightGrams: 10000,  // 10kg
      capacityHeightCm: 35,        // 35cm
      capacityWidthCm: 30,         // 30cm
      contactPerson: 'Marie République',
      contactPhone: '01 42 00 11 22',
      status: 'active'
    },
    {
      representantId: '8',
      name: 'Tabac Saint-Germain Paris',
      address: '45 Boulevard Saint-Germain, 75005 Paris',
      city: 'Paris',
      latitude: '48.8529',
      longitude: '2.3492',
      capacityWeightGrams: 15000,  // 15kg - compatible avec package test
      capacityHeightCm: 40,        // 40cm
      capacityWidthCm: 35,         // 35cm
      contactPerson: 'Pierre Saint-Germain',
      contactPhone: '01 43 54 78 90',
      status: 'active'
    },
    // Point relais pour test géolocalisation (proche des coordonnées de test)
    {
      representantId: '1', // Admin user
      name: 'Bureau Poste Châtelet',
      address: '2 Rue de Rivoli, 75001 Paris',
      city: 'Paris',
      latitude: '48.8583',  // Proche de 48.8566 (coordonnées de test)
      longitude: '2.3470',  // Proche de 2.3522 (coordonnées de test)
      capacityWeightGrams: 25000,  // 25kg
      capacityHeightCm: 50,        // 50cm
      capacityWidthCm: 45,         // 45cm
      contactPerson: 'Sophie Châtelet',
      status: 'active'
    },
    // Point relais hors de Paris pour test de filtrage géographique
    {
      representantId: '8',
      name: 'Relais Lyon Bellecour',
      address: '8 Place Bellecour, 69002 Lyon',
      city: 'Lyon',
      latitude: '45.7578',
      longitude: '4.8320',
      capacityWeightGrams: 20000,  // 20kg
      capacityHeightCm: 45,        // 45cm
      capacityWidthCm: 40,         // 40cm
      contactPerson: 'Jean Lyon',
      status: 'active'
    },
    // Point relais avec faible capacité pour test de compatibilité
    {
      representantId: '8',
      name: 'Petit Dépôt République',
      address: '22 Rue de la République, 75003 Paris',
      city: 'Paris',
      latitude: '48.8627',
      longitude: '2.3647',
      capacityWeightGrams: 1000,   // 1kg - incompatible avec package test de 2kg
      capacityHeightCm: 15,        // 15cm - incompatible avec package test de 25cm
      capacityWidthCm: 12,         // 12cm - incompatible avec package test de 20cm
      contactPerson: 'Paul Petit',
      status: 'active'
    },
    // Point relais en maintenance pour validation du filtrage par statut
    {
      representantId: '1',
      name: 'Relais Opéra Maintenance',
      address: '10 Avenue de l\'Opéra, 75001 Paris',
      city: 'Paris',
      latitude: '48.8656',
      longitude: '2.3354',
      capacityWeightGrams: 30000,
      capacityHeightCm: 60,
      capacityWidthCm: 50,
      contactPerson: 'Marie Maintenance',
      status: 'maintenance' // Statut non-actif pour vérifier le filtrage
    }
  ]).returning();
  
  console.log(`✅ Seeded ${insertedRelayPoints.length} relay points for search tests`);
  console.log('📍 Geographic distribution:');
  insertedRelayPoints.forEach(rp => {
    console.log(`  - ${rp.name}: ${rp.address} (${rp.status})`);
  });
  
  return insertedRelayPoints;
}

// =============================================================================
// HOOKS POUR SEARCH RELAY POINTS
// =============================================================================

// Hook pour les tests de recherche de points relais
Before({ tags: '@relay-point-search' }, async function () {
  await seedRelayPointsForSearchTests();
});