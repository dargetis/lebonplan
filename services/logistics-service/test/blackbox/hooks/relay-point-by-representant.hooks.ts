import { Before, After } from '@cucumber/cucumber';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import { Pool } from 'pg';
import * as schema from '../../../src/database/schema';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { v4 as uuidv4 } from 'uuid';

// Utiliser la connexion partagée depuis le hook global
let db: NodePgDatabase<typeof schema>;
let pool: Pool;

// Variables globales pour stocker les IDs de test
let seedDataIds: string[] = [];

async function cleanupRelayPointByRepresentantData() {
  try {
    if (seedDataIds.length > 0) {
      await db.delete(schema.relayPoints).where(inArray(schema.relayPoints.id, seedDataIds));
    }
    console.log('✅ Relay point by-representant data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up relay point by-representant data:', error);
  }
}

async function seedRelayPointsForByRepresentantTests() {
  console.log('🎯 Seeding relay points for by-representant tests...');

  // Clean d'abord les données existantes
  await cleanupRelayPointByRepresentantData();

  // Reset la liste des IDs
  seedDataIds = [];

  try {
    // 3 relay points for repr-multiple-id
    const id1 = uuidv4();
    const id2 = uuidv4();
    const id3 = uuidv4();
    const id4 = uuidv4(); // 1 relay point for repr-single-id

    seedDataIds = [id1, id2, id3, id4];

    await db.insert(schema.relayPoints).values([
      {
        id: id1,
        representantId: 'repr-multiple-id',
        name: 'Point Relais Douala Centre',
        address: '123 Avenue de la Liberté, Douala',
        city: 'Douala',
        latitude: '4.0511000',
        longitude: '9.7679000',
        capacityWeightGrams: 15000,
        capacityHeightCm: 50,
        capacityWidthCm: 40,
        contactPerson: 'Jean Mboma',
        contactPhone: '+237670123456',
        contactEmail: 'jean.mboma@pointrelais.cm',
        status: 'active',
        openingHours: 'Lun-Ven: 8h-18h, Sam: 8h-14h',
        specialInstructions: 'Accès par l\'arrière du bâtiment'
      },
      {
        id: id2,
        representantId: 'repr-multiple-id',
        name: 'Point Relais Douala Akwa',
        address: '456 Rue du Commerce, Douala',
        city: 'Douala',
        latitude: '4.0611000',
        longitude: '9.7779000',
        capacityWeightGrams: 25000,
        capacityHeightCm: 60,
        capacityWidthCm: 50,
        contactPerson: 'Marie Ngozi',
        contactPhone: '+237670234567',
        contactEmail: 'marie.ngozi@pointrelais.cm',
        status: 'active',
        openingHours: 'Lun-Sam: 7h-20h',
        specialInstructions: undefined
      },
      {
        id: id3,
        representantId: 'repr-multiple-id',
        name: 'Point Relais Douala Bonanjo',
        address: '789 Boulevard de la Réunification, Douala',
        city: 'Douala',
        latitude: '4.0411000',
        longitude: '9.7579000',
        capacityWeightGrams: 20000,
        capacityHeightCm: 55,
        capacityWidthCm: 45,
        contactPerson: 'Paul Etame',
        contactPhone: '+237670345678',
        contactEmail: 'paul.etame@pointrelais.cm',
        status: 'maintenance',
        openingHours: 'Lun-Ven: 9h-17h',
        specialInstructions: 'Maintenance programmée ce mois'
      },
      {
        id: id4,
        representantId: 'repr-single-id',
        name: 'Point Relais Yaoundé Centre',
        address: '321 Avenue Kennedy, Yaoundé',
        city: 'Yaoundé',
        latitude: '3.8667000',
        longitude: '11.5167000',
        capacityWeightGrams: 30000,
        capacityHeightCm: 70,
        capacityWidthCm: 60,
        contactPerson: 'Alice Mvogo',
        contactPhone: '+237670456789',
        contactEmail: 'alice.mvogo@pointrelais.cm',
        status: 'active',
        openingHours: 'Lun-Dim: 6h-22h',
        specialInstructions: 'Point relais principal de Yaoundé'
      }
    ]);

    console.log(`✅ Seeded ${seedDataIds.length} relay points for by-representant tests`);
  } catch (error) {
    console.error('❌ Failed to seed relay points for by-representant tests:', error);
    throw error;
  }
}

Before({ tags: '@relay-point-by-representant' }, async function () {
  // Initialiser la connexion DB
  const databaseUrl = process.env.POSTGRES_DATABASE_URL || 'postgresql://lebonplan:lebonplan@127.0.0.1:5432/lebonplan-logistics';

  if (!pool) {
    pool = new Pool({
      connectionString: databaseUrl,
    });
    db = drizzle(pool, { schema });
  }

  await seedRelayPointsForByRepresentantTests();
});

After({ tags: '@relay-point-by-representant' }, async function () {
  await cleanupRelayPointByRepresentantData();
  seedDataIds = [];
});

export { };