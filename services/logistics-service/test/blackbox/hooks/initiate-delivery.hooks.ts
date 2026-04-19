import { Before, After } from '@cucumber/cucumber';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { Pool } from 'pg';
import * as schema from '../../../src/database/schema';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { v4 as uuidv4 } from 'uuid';

// Variables pour cette feature uniquement
let db: NodePgDatabase<typeof schema>;
let pool: Pool;

// Variables globales pour IDs de test 
let testPackageId1: string;
let testPackageId2: string; 
let testRelayPointId1: string;
let testRelayPointId2: string;
let testRelayPointId3: string;
let testDeliveryId1: string;
let testDeliveryId2: string;

async function cleanupInitiateDeliveryData() {
  try {
    // Clean up in reverse order of dependencies
    await db.delete(schema.deliverySteps);
    await db.delete(schema.deliveries);
    await db.delete(schema.packages);
    await db.delete(schema.relayPoints);
    console.log('✅ Initiate delivery data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up initiate delivery data:', error);
  }
}

async function seedInitiateDeliveryData() {
  console.log('🎯 Seeding initiate delivery test data...');
  
  // Générer des IDs uniques
  testPackageId1 = uuidv4();
  testPackageId2 = uuidv4();
  testRelayPointId1 = uuidv4();
  testRelayPointId2 = uuidv4();
  testRelayPointId3 = uuidv4();
  testDeliveryId1 = uuidv4();
  testDeliveryId2 = uuidv4();

  // Clean d'abord
  await cleanupInitiateDeliveryData();

  // 1. Créer les points relais nécessaires
  const relayPointsData = [
    {
      id: testRelayPointId1, // pour initiation réussie
      representantId: 'relay-manager-1',
      name: 'Point Relais Initiation',
      address: '123 Rue du Dépôt, 75001 Paris',
      city: 'Paris',
      latitude: '48.8606',
      longitude: '2.3376',
      status: 'active' as const,
      capacityWeightGrams: 10000, // 10kg - compatible avec nos packages de test
      capacityHeightCm: 50,
      capacityWidthCm: 40
    },
    {
      id: testRelayPointId2, // pour package déjà initié
      representantId: 'relay-manager-2', 
      name: 'Point Relais Déjà Utilisé',
      address: '456 Avenue du Transport, 75002 Paris',
      city: 'Paris',
      latitude: '48.8706',
      longitude: '2.3476',
      status: 'active' as const,
      capacityWeightGrams: 15000, // 15kg
      capacityHeightCm: 60,
      capacityWidthCm: 50
    },
    {
      id: testRelayPointId3, // autre point relais
      representantId: 'relay-manager-3',
      name: 'Point Relais Alternatif',
      address: '789 Boulevard de la Logistique, 75003 Paris',
      city: 'Paris',
      latitude: '48.8806',
      longitude: '2.3576',
      status: 'active' as const,
      capacityWeightGrams: 20000, // 20kg
      capacityHeightCm: 70,
      capacityWidthCm: 60
    }
  ];

  for (const relayPointData of relayPointsData) {
    await db.insert(schema.relayPoints).values(relayPointData);
  }

  // 2. Créer les packages de test

  // Package normal (seller1) - pas encore initié
  const packageForSeller1 = {
    id: testPackageId1,
    code: 'LBP-20250815-INIT001',
    orderId: 'order-init-001',
    sellerId: '3', // userId seller1 from userCache.json
    buyerId: '2', // userId buyer1 from userCache.json
    finalRelayPointId: testRelayPointId1,
    initialRelayPointId: null, // PAS ENCORE INITIÉ
    weightGrams: 2000, // 2kg - dimensions obligatoires
    heightCm: 25,
    widthCm: 20,
    description: 'Package à initier par seller1',
    qrCodePath: '/qr-codes/LBP-20250815-INIT001.png',
    status: 'CREATED' as const
  };

  await db.insert(schema.packages).values(packageForSeller1);

  // Package déjà initié (seller1) - pour test de double initiation
  const packageAlreadyInitiated = {
    id: testPackageId2,
    code: 'LBP-20250815-INIT002',
    orderId: 'order-init-002',
    sellerId: '3', // userId seller1 from userCache.json
    buyerId: '2', // userId buyer1 from userCache.json
    finalRelayPointId: testRelayPointId1,
    initialRelayPointId: testRelayPointId2, // DÉJÀ INITIÉ
    weightGrams: 3000, // 3kg
    heightCm: 30,
    widthCm: 25,
    description: 'Package déjà initié par seller1',
    qrCodePath: '/qr-codes/LBP-20250815-INIT002.png',
    status: 'CREATED' as const // La progression métier est portée par delivery/deliverySteps
  };

  await db.insert(schema.packages).values(packageAlreadyInitiated);

  // 3. Créer les deliveries associées
  const deliveries = [
    {
      id: testDeliveryId1,
      packageId: packageForSeller1.id,
      status: 'pending' as const,
      estimatedEnd: null
    },
    {
      id: testDeliveryId2,
      packageId: packageAlreadyInitiated.id,
      status: 'in_progress' as const, // Corrigé: 'active' n'existe pas
      estimatedEnd: null
    }
  ];

  await db.insert(schema.deliveries).values(deliveries);

  // 4. Créer une étape pour le package déjà initié  
  const existingStep = {
    id: uuidv4(),
    deliveryId: testDeliveryId2,
    previousStepId: null,
    nextStepId: null,
    handlerType: 'SELLER' as const,
    handlerId: '3', // userId seller1 from userCache.json
    recipientType: 'RELAY_POINT' as const,
    recipientId: testRelayPointId2,
    isMandatory: true,
    description: 'Dépôt initial par le vendeur',
    relayPointId: testRelayPointId2,
    status: 'active' as const
  };

  await db.insert(schema.deliverySteps).values(existingStep);

  console.log('✅ Initiate delivery test data seeded successfully');
  return {
    packageIdForSeller1: testPackageId1,
    expectedDeliveryId: testDeliveryId1,
    expectedTrackingCode: packageForSeller1.code,
    expectedQrCodeUrl: `/packages/${packageForSeller1.code}/qrcode`,
    initialRelayPointId: testRelayPointId1,
    anotherRelayPointId: testRelayPointId3,
    packageIdAlreadyInitiated: testPackageId2,
    nonExistentPackageId: '99999999-1111-2222-3333-444444444444',
    nonExistentRelayPointId: '99999999-1111-2222-3333-444444444445',
    initiatedPackage: {
      id: testPackageId2,
      initialRelayPointId: testRelayPointId2
    }
  };
}

Before({ tags: '@package-initiate-delivery' }, async function () {
  console.log('🔄 Setting up initiate-delivery test data...');
  
  // Initialize database connection pour cette feature
  const databaseUrl = process.env.POSTGRES_DATABASE_URL || 'postgresql://lebonplan:lebonplan@127.0.0.1:5432/lebonplan-logistics';
  
  try {
    pool = new Pool({ connectionString: databaseUrl });
    db = drizzle(pool, { schema });
    
    const testData = await seedInitiateDeliveryData();
    this.testData = testData;
    console.log('✅ Initiate-delivery test data setup completed');
  } catch (error) {
    console.error('❌ Failed to setup initiate-delivery test data:', error);
    throw error;
  }
});

After({ tags: '@package-initiate-delivery' }, async function () {
  console.log('🧹 Cleaning up initiate-delivery test data...');
  try {
    await cleanupInitiateDeliveryData();
    this.testData = {};
    
    // Fermer la connexion DB
    if (pool) {
      await pool.end();
    }
    
    console.log('✅ Initiate-delivery test data cleanup completed');
  } catch (error) {
    console.error('❌ Failed to cleanup initiate-delivery test data:', error);
  }
});
