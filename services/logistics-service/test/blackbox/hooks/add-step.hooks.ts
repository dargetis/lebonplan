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

// Variables globales pour IDs de test - générées dans la fonction seed
let testDeliveryId1: string;
let testDeliveryId2: string; // Pour tests d'immutabilité
let testDeliveryId3: string; // Pour test livraison terminée (buyer completed)
let testPackageId1: string;
let testPackageId2: string; // Pour tests d'immutabilité
let testPackageId3: string; // Pour test livraison terminée
let testRelayPointId1: string;
let testRelayPointId2: string;
let testRelayPointId3: string;
let testTransporterId1: string;
let testStepId1: string;
let testStepId2: string;
let testStepId3: string; // Step completed pour tests immutabilité
let testStepId4: string; // Step pending après completed
let testStepId5: string; // Step buyer completed pour livraison terminée

async function cleanupAddStepData() {
  try {
    // Vérifier l'état avant le cleanup
    const stepsBeforeCleanup = await db.select().from(schema.deliverySteps);
    console.log('🧹 Steps before cleanup:', stepsBeforeCleanup.length, 'found');
    
    // Clean up in reverse order of dependencies
    await db.delete(schema.deliverySteps);
    await db.delete(schema.deliveries);
    await db.delete(schema.packages);
    await db.delete(schema.transporters);
    await db.delete(schema.relayPoints);
    console.log('✅ Add step data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up add step data:', error);
  }
}

async function seedAddStepData() {
  console.log('🎯 Seeding add step test data...');
  
  // Générer les UUIDs à chaque seed (comme les autres tests qui fonctionnent)
  testDeliveryId1 = uuidv4();
  testDeliveryId2 = uuidv4();
  testDeliveryId3 = uuidv4();
  testPackageId1 = uuidv4();
  testPackageId2 = uuidv4();
  testPackageId3 = uuidv4();
  testRelayPointId1 = uuidv4();
  testRelayPointId2 = uuidv4();
  testRelayPointId3 = uuidv4();
  testTransporterId1 = uuidv4();
  testStepId1 = uuidv4();
  testStepId2 = uuidv4();
  testStepId3 = uuidv4();
  testStepId4 = uuidv4();
  testStepId5 = uuidv4();
  
  console.log('📋 Generated fresh IDs:', {
    testDeliveryId1,
    testStepId1,
    testStepId2
  });

  // Clean d'abord
  await cleanupAddStepData();

  // 1. Créer les transporteurs
  const transporterData = {
    id: testTransporterId1,
    representantId: '6', // userId transporter1 from userCache.json
    name: 'Transport Express Cameroun',
    type: 'MOTO' as const,
    capacityWeightGrams: 50000, // 50kg
    capacityHeightCm: 100,
    capacityWidthCm: 80,
    zones: 'Yaoundé,Douala',
    phoneNumber: '+237123456789',
    email: 'transport@express.cm',
    status: 'LIBRE' as const,
    isAvailable: true
  };

  await db.insert(schema.transporters).values(transporterData);

  // 2. Créer les points relais nécessaires
  const relayPointsData = [
    {
      id: testRelayPointId1, // Point relais pour relay_point_representative1 (SON SEUL relay point)
      representantId: '8', // userId relay_point_representative1
      name: 'Superette du Carrefour',
      address: '123 Avenue de la Réunification, Yaoundé',
      city: 'Yaoundé',
      latitude: '3.8480',
      longitude: '11.5021',
      status: 'active' as const,
      capacityWeightGrams: 25000, // 25kg
      capacityHeightCm: 80,
      capacityWidthCm: 60
    },
    {
      id: testRelayPointId2, // Point relais géré par relay_point_representative2
      representantId: '9', // userId relay_point_representative2 (à créer dans userCache)
      name: 'Pharmacie de la République',
      address: '456 Place de la République, Douala',
      city: 'Douala',
      latitude: '4.0511',
      longitude: '9.7679',
      status: 'active' as const,
      capacityWeightGrams: 30000, // 30kg
      capacityHeightCm: 90,
      capacityWidthCm: 70
    },
    {
      id: testRelayPointId3, // Point relais géré par relay_point_representative2 aussi
      representantId: '9', // userId relay_point_representative2
      name: 'Tabac-Presse Étoile',
      address: '789 Boulevard du 20 Mai, Yaoundé',
      city: 'Yaoundé',
      latitude: '3.8580',
      longitude: '11.5121',
      status: 'active' as const,
      capacityWeightGrams: 20000, // 20kg
      capacityHeightCm: 70,
      capacityWidthCm: 50
    }
  ];

  for (const relayPointData of relayPointsData) {
    await db.insert(schema.relayPoints).values(relayPointData);
  }

  // 3. Créer le package de test
  const packageData = {
    id: testPackageId1,
    code: 'LBP-20250816-STEP001',
    orderId: 'order-step-001',
    sellerId: '3', // userId seller1 from userCache.json
    buyerId: '2', // userId buyer1 from userCache.json
    finalRelayPointId: testRelayPointId3,
    initialRelayPointId: testRelayPointId1, // Déjà initié
    weightGrams: 5000, // 5kg
    heightCm: 30,
    widthCm: 25,
    description: 'Package pour test ajout étapes',
    qrCodePath: '/qr-codes/LBP-20250816-STEP001.png',
    status: 'IN_TRANSIT' as const
  };

  await db.insert(schema.packages).values(packageData);

  // 4. Créer la delivery avec étapes existantes
  const deliveryData = {
    id: testDeliveryId1,
    packageId: testPackageId1,
    status: 'in_progress' as const,
    estimatedEnd: null
  };

  await db.insert(schema.deliveries).values(deliveryData);

  // 4.2. Créer package et delivery pour tests d'immutabilité
  const packageData2 = {
    id: testPackageId2,
    code: 'LBP-20250816-IMMU001',
    orderId: 'order-immutable-001',
    sellerId: '3', // userId seller1
    buyerId: '2', // userId buyer1
    finalRelayPointId: testRelayPointId3,
    initialRelayPointId: testRelayPointId1,
    weightGrams: 3000, // 3kg
    heightCm: 25,
    widthCm: 20,
    description: 'Package pour test immutabilité',
    qrCodePath: '/qr-codes/LBP-20250816-IMMU001.png',
    status: 'IN_TRANSIT' as const
  };

  await db.insert(schema.packages).values(packageData2);

  const deliveryData2 = {
    id: testDeliveryId2,
    packageId: testPackageId2,
    status: 'in_progress' as const,
    estimatedEnd: null
  };

  await db.insert(schema.deliveries).values(deliveryData2);

  // 4.3. Créer package et delivery pour test livraison terminée (buyer completed)
  const packageData3 = {
    id: testPackageId3,
    code: 'LBP-20250816-TERM001',
    orderId: 'order-terminated-001',
    sellerId: '3', // userId seller1
    buyerId: '2', // userId buyer1
    finalRelayPointId: testRelayPointId3,
    initialRelayPointId: testRelayPointId1,
    weightGrams: 2000, // 2kg
    heightCm: 20,
    widthCm: 15,
    description: 'Package pour test livraison terminée',
    qrCodePath: '/qr-codes/LBP-20250816-TERM001.png',
    status: 'DELIVERED' as const
  };

  await db.insert(schema.packages).values(packageData3);

  const deliveryData3 = {
    id: testDeliveryId3,
    packageId: testPackageId3,
    status: 'completed' as const,
    estimatedEnd: null,
    completedAt: new Date()
  };

  await db.insert(schema.deliveries).values(deliveryData3);

  // 5. Créer les étapes existantes dans la LinkedList
  const steps = [
    {
      id: testStepId1, // Première étape (seller → relay_point)
      deliveryId: testDeliveryId1,
      previousStepId: null,
      nextStepId: testStepId2,
      handlerType: 'SELLER' as const,
      handlerId: '3', // userId seller1
      recipientType: 'RELAY_POINT' as const,
      recipientId: testRelayPointId1,
      isMandatory: true,
      description: 'Dépôt vendeur → Point relais République',
      relayPointId: testRelayPointId1,
      status: 'completed' as const
    },
    {
      id: testStepId2, // Étape finale (relay_point → buyer) 
      deliveryId: testDeliveryId1,
      previousStepId: testStepId1,
      nextStepId: null,
      handlerType: 'RELAY_POINT' as const,
      handlerId: testRelayPointId3,
      recipientType: 'BUYER' as const,
      recipientId: '2', // userId buyer1
      isMandatory: true,
      description: 'Récupération acheteur au point relais final',
      relayPointId: testRelayPointId3,
      status: 'pending' as const
    }
  ];

  // 6. Créer étapes pour tests d'immutabilité (avec étape completed)
  const immutabilitySteps = [
    {
      id: testStepId3, // Étape completed pour tests immutabilité
      deliveryId: testDeliveryId2,
      previousStepId: null,
      nextStepId: testStepId4,
      handlerType: 'SELLER' as const,
      handlerId: '3', // userId seller1
      recipientType: 'RELAY_POINT' as const,
      recipientId: testRelayPointId1,
      isMandatory: true,
      description: 'Dépôt vendeur → Point relais (COMPLETED)',
      relayPointId: testRelayPointId1,
      status: 'completed' as const,
      completedAt: new Date()
    },
    {
      id: testStepId4, // Étape completed après completed = ZONE FIGÉE
      deliveryId: testDeliveryId2,
      previousStepId: testStepId3,
      nextStepId: null,
      handlerType: 'TRANSPORTER' as const, // TRANSPORTER au lieu de RELAY_POINT
      handlerId: testTransporterId1, // transporterId au lieu de relayPointId
      recipientType: 'RELAY_POINT' as const, // RELAY_POINT au lieu de BUYER
      recipientId: testRelayPointId2, // relayPointId2 au lieu de buyerId
      isMandatory: true,
      description: 'Transport vers point relais final (COMPLETED - Zone figée)',
      relayPointId: testRelayPointId2,
      status: 'completed' as const,
      completedAt: new Date()
    }
  ];

  // 7. Créer étape pour test livraison terminée (buyer completed)
  const terminatedDeliverySteps = [
    {
      id: testStepId5, // Étape buyer completed pour livraison terminée
      deliveryId: testDeliveryId3,
      previousStepId: null,
      nextStepId: null,
      handlerType: 'RELAY_POINT' as const,
      handlerId: testRelayPointId1,
      recipientType: 'BUYER' as const,
      recipientId: '2', // userId buyer1
      isMandatory: true,
      description: 'Récupération acheteur (COMPLETED - Livraison terminée)',
      relayPointId: testRelayPointId1,
      status: 'completed' as const,
      completedAt: new Date()
    }
  ];

  await db.insert(schema.deliverySteps).values(steps);
  await db.insert(schema.deliverySteps).values(immutabilitySteps);
  await db.insert(schema.deliverySteps).values(terminatedDeliverySteps);

  // Vérification CRITIQUE : Drizzle respecte-t-il nos UUIDs ?
  const insertedSteps = await db.select().from(schema.deliverySteps).where(
    eq(schema.deliverySteps.deliveryId, testDeliveryId1)
  );
  console.log('🔍 CRITICAL CHECK - Steps we tried to insert:', steps.map(s => ({ id: s.id, status: s.status })));
  console.log('🔍 CRITICAL CHECK - Steps actually inserted:', insertedSteps.map(s => ({ id: s.id, status: s.status })));
  console.log('🔍 UUID MATCH CHECK:', {
    expectedFirstStep: testStepId1,
    actualFirstStep: insertedSteps[0]?.id,
    match: insertedSteps[0]?.id === testStepId1
  });
  
  const insertedImmutabilitySteps = await db.select().from(schema.deliverySteps).where(
    eq(schema.deliverySteps.deliveryId, testDeliveryId2)
  );
  console.log('📋 Immutability steps inserted for delivery', testDeliveryId2, ':', insertedImmutabilitySteps.map(s => ({ id: s.id, status: s.status })));


  console.log('✅ Add step test data seeded successfully');
  console.log('🎯 Test data IDs generated:', {
    deliveryIdWithSteps: testDeliveryId1,
    firstStepId: testStepId1,
    finalStepId: testStepId2
  });
  return {
    // Delivery et étapes normales
    deliveryIdWithSteps: testDeliveryId1,
    firstStepId: testStepId1,
    finalStepId: testStepId2,
    
    // Delivery et étapes pour tests d'immutabilité
    deliveryIdWithCompletedSteps: testDeliveryId2,
    completedStepId: testStepId3,
    pendingAfterCompletedStepId: testStepId4,
    
    // Delivery et étapes pour test livraison terminée
    deliveryIdWithBuyerCompleted: testDeliveryId3,
    buyerCompletedStepId: testStepId5,
    
    // Points relais
    availableRelayPointId: testRelayPointId1,
    representantOwnedRelayPoint: testRelayPointId1, // Géré par relay_point_representative1
    finalRelayPointId: testRelayPointId3,
    
    // Transporteur et entités
    testTransporterId1: testTransporterId1,
    resolvedTransporterId: testTransporterId1, // Pour auto-assignment tests
    
    // Utilisateurs
    transporter1UserId: '6',
    relay_point_representative1UserId: '8',
    seller1UserId: '3',
    buyer1UserId: '2',
    buyerUserId: '2', // Alias pour buyer1UserId 
    adminUserId: '1',
    
    // Entités inexistantes pour tests d'erreur
    nonExistentDeliveryId: '99999999-1111-2222-3333-444444444444',
    nonExistentRelayPointId: '99999999-1111-2222-3333-444444444445',
    
    // Variables pour nouveaux éléments créés
    newStepId: '{{newStepId}}' // Sera résolu dynamiquement
  };
}

Before({ tags: '@delivery-add-step' }, async function () {
  console.log('🔄 Setting up add-step test data...');
  
  // Initialize database connection pour cette feature
  const databaseUrl = process.env.POSTGRES_DATABASE_URL || 'postgresql://lebonplan:lebonplan@127.0.0.1:5432/lebonplan-logistics';
  
  try {
    pool = new Pool({ connectionString: databaseUrl });
    db = drizzle(pool, { schema });
    
    const testData = await seedAddStepData();
    this.testData = testData;
    console.log('✅ Add-step test data setup completed');
    console.log('📝 this.testData assigned:', { 
      deliveryIdWithSteps: this.testData.deliveryIdWithSteps,
      firstStepId: this.testData.firstStepId
    });
  } catch (error) {
    console.error('❌ Failed to setup add-step test data:', error);
    throw error;
  }
});

After({ tags: '@delivery-add-step' }, async function () {
  console.log('🧹 Cleaning up add-step test data...');
  try {
    await cleanupAddStepData();
    this.testData = {};
    
    // Fermer la connexion DB
    if (pool) {
      await pool.end();
    }
    
    console.log('✅ Add-step test data cleanup completed');
  } catch (error) {
    console.error('❌ Failed to cleanup add-step test data:', error);
  }
});
