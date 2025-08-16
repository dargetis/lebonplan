import { Before, After } from '@cucumber/cucumber';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { Pool } from 'pg';
import * as schema from '../../../src/database/schema';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import * as fs from 'fs/promises';

// Variables pour cette feature uniquement
let db: NodePgDatabase<typeof schema>;
let pool: Pool;

// Variables globales pour IDs de test 
let testPackageId1: string; // packageForSeller1 - étape seller deposit
let testPackageId2: string; // packageAtRelayPoint - étape relay point reception
let testPackageId3: string; // packageForRegeneration - test régénération
let testRelayPointId1: string;
let testRelayPointId2: string;
let testDeliveryId1: string;
let testDeliveryId2: string;
let testDeliveryId3: string;

async function cleanupScanQRCodeData() {
  try {
    // Clean up in reverse order of dependencies
    await db.delete(schema.deliverySteps);
    await db.delete(schema.deliveries);
    await db.delete(schema.packages);
    await db.delete(schema.relayPoints);
    console.log('✅ Scan QR code data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up scan QR code data:', error);
  }
}

async function seedScanQRCodeData() {
  console.log('🎯 Seeding scan QR code test data...');
  
  // Générer des IDs uniques
  testPackageId1 = uuidv4();
  testPackageId2 = uuidv4();
  testPackageId3 = uuidv4();
  testRelayPointId1 = uuidv4();
  testRelayPointId2 = uuidv4();
  testDeliveryId1 = uuidv4();
  testDeliveryId2 = uuidv4();
  testDeliveryId3 = uuidv4();

  // Clean d'abord
  await cleanupScanQRCodeData();

  // 1. Créer les points relais nécessaires
  const relayPointsData = [
    {
      id: testRelayPointId1,
      representantId: '8', // userId relay_point_representative1 from userCache.json
      name: 'Point Relais Central Scan',
      address: '123 Rue du Commerce, Douala',
      status: 'active' as const,
      capacityWeightGrams: 15000,
      capacityHeightCm: 60,
      capacityWidthCm: 50
    },
    {
      id: testRelayPointId2,
      representantId: '8', // userId relay_point_representative1 from userCache.json
      name: 'Point Relais Réception',
      address: '456 Avenue de la Logistique, Douala',
      status: 'active' as const,
      capacityWeightGrams: 20000,
      capacityHeightCm: 70,
      capacityWidthCm: 60
    }
  ];

  for (const relayPointData of relayPointsData) {
    await db.insert(schema.relayPoints).values(relayPointData);
  }

  // 2. Créer les packages de test avec différents états
  
  // Package 1: Prêt pour dépôt vendeur (étape initiale)
  const packageForSeller1 = {
    id: testPackageId1,
    code: 'LBP-20250816-SCAN001',
    orderId: 'order-scan-001',
    sellerId: '3', // userId seller1 from userCache.json
    buyerId: '2', // userId buyer1 from userCache.json
    finalRelayPointId: testRelayPointId1,
    initialRelayPointId: testRelayPointId1, // Déjà initié
    weightGrams: 2500,
    heightCm: 20,
    widthCm: 25,
    description: 'Package ready for seller deposit scan',
    qrCodePath: null, // Laisser null pour génération automatique
    status: 'CREATED' as const
  };

  await db.insert(schema.packages).values(packageForSeller1);

  // Package 2: À l'étape de réception point relais
  const packageAtRelayPoint = {
    id: testPackageId2,
    code: 'LBP-20250816-SCAN002',
    orderId: 'order-scan-002',
    sellerId: '3', // userId seller1 from userCache.json
    buyerId: '2', // userId buyer1 from userCache.json
    finalRelayPointId: testRelayPointId2,
    initialRelayPointId: testRelayPointId2,
    weightGrams: 1800,
    heightCm: 15,
    widthCm: 20,
    description: 'Package at relay point reception step',
    qrCodePath: null, // Laisser null pour génération automatique
    status: 'DEPOSITED' as const // Package déjà déposé par le vendeur
  };

  await db.insert(schema.packages).values(packageAtRelayPoint);

  // Package 3: Pour test de régénération (fichier QR sera supprimé)
  const packageForRegeneration = {
    id: testPackageId3,
    code: 'LBP-20250816-REGEN001',
    orderId: 'order-regen-001',
    sellerId: '3', // userId seller1 from userCache.json
    buyerId: '2', // userId buyer1 from userCache.json
    finalRelayPointId: testRelayPointId1,
    initialRelayPointId: testRelayPointId1,
    weightGrams: 3000,
    heightCm: 25,
    widthCm: 30,
    description: 'Package for QR regeneration test',
    qrCodePath: null, // Laisser null pour génération automatique
    status: 'CREATED' as const
  };

  await db.insert(schema.packages).values(packageForRegeneration);

  // 3. Créer les deliveries associées
  const deliveries = [
    {
      id: testDeliveryId1,
      packageId: packageForSeller1.id,
      status: 'in_progress' as const, // Livraison en cours - étape seller deposit
      transporterId: null,
      estimatedEnd: null
    },
    {
      id: testDeliveryId2,
      packageId: packageAtRelayPoint.id,
      status: 'in_progress' as const, // Livraison en cours - étape relay reception
      transporterId: null,
      estimatedEnd: null
    },
    {
      id: testDeliveryId3,
      packageId: packageForRegeneration.id,
      status: 'in_progress' as const,
      transporterId: null,
      estimatedEnd: null
    }
  ];

  await db.insert(schema.deliveries).values(deliveries);

  // 4. Créer les étapes de livraison (delivery steps) pour simuler les workflows
  
  // Générer les IDs des steps à l'avance pour les références
  const sellerDepositStepId = uuidv4();
  const relayReceptionStepId = uuidv4();
  const regenStepId = uuidv4();
  
  // Étape 1: Package1 - Relay point reception step (active, prêt pour scan par relay representative)
  const relayReceptionStep1 = {
    id: sellerDepositStepId,
    deliveryId: testDeliveryId1,
    previousStepId: null,
    nextStepId: null, // Sera rempli après création de la step suivante
    handlerType: 'SELLER' as const,
    handlerId: '3', // userId seller1 from userCache.json
    recipientType: 'RELAY_POINT' as const,
    recipientId: testRelayPointId1, // UUID du relay point
    isMandatory: true,
    description: 'Réception du package au point relais après dépôt vendeur',
    relayPointId: testRelayPointId1,
    status: 'active' as const // Étape courante - prête pour scan
  };

  await db.insert(schema.deliverySteps).values(relayReceptionStep1);

  // Étape 2: Package2 - Relay point reception step (active, prêt pour scan par relay representative)
  const relayReceptionStep = {
    id: relayReceptionStepId,
    deliveryId: testDeliveryId2,
    previousStepId: null, // Précédente étape (seller deposit) déjà complétée
    nextStepId: null,
    handlerType: 'RELAY_POINT' as const,
    handlerId: '8', // userId relay_point_representative1 from userCache.json
    recipientType: 'RELAY_POINT' as const,
    recipientId: testRelayPointId2, // UUID du relay point
    isMandatory: true,
    description: 'Réception du package au point relais',
    relayPointId: testRelayPointId2,
    status: 'active' as const // Étape courante - prête pour scan
  };

  await db.insert(schema.deliverySteps).values(relayReceptionStep);

  // Étape 3: Package3 - Pour régénération
  const regenStep = {
    id: regenStepId,
    deliveryId: testDeliveryId3,
    previousStepId: null,
    nextStepId: null,
    handlerType: 'SELLER' as const,
    handlerId: '3', // userId seller1 from userCache.json
    recipientType: 'RELAY_POINT' as const,
    recipientId: testRelayPointId1, // UUID du relay point
    isMandatory: true,
    description: 'Étape pour test de régénération QR',
    relayPointId: testRelayPointId1,
    status: 'active' as const
  };

  await db.insert(schema.deliverySteps).values(regenStep);

  // 5. IMPORTANT: Mettre à jour les deliveries avec les currentStepId
  await db.update(schema.deliveries)
    .set({ currentStepId: sellerDepositStepId })
    .where(eq(schema.deliveries.id, testDeliveryId1));

  await db.update(schema.deliveries)
    .set({ currentStepId: relayReceptionStepId })
    .where(eq(schema.deliveries.id, testDeliveryId2));

  await db.update(schema.deliveries)
    .set({ currentStepId: regenStepId })
    .where(eq(schema.deliveries.id, testDeliveryId3));

  console.log('✅ Scan QR code test data seeded successfully');
  
  return {
    // Variables pour les scénarios de test
    packageForSeller1: testPackageId1,
    packageTrackingCode: packageForSeller1.code,
    packageAtRelayPoint: testPackageId2,
    packageAtRelayPointCode: packageAtRelayPoint.code,
    packageForRegeneration: testPackageId3,
    packageRegenerationCode: packageForRegeneration.code,
    relayPointId1: testRelayPointId1,
    relayPointId2: testRelayPointId2,
    
    // QR codes pour tests d'erreur - maintenant en valeur directe dans la feature
    
    // Données pour validation
    sellerUserId: '3',
    buyerUserId: '2',
    relayRepresentativeUserId: '8'
  };
}

Before({ tags: '@package-scan-qrcode' }, async function () {
  console.log('🔄 Setting up scan QR code test data...');
  
  // Initialize database connection pour cette feature
  const databaseUrl = process.env.POSTGRES_DATABASE_URL || 'postgresql://lebonplan:lebonplan@127.0.0.1:5432/lebonplan-logistics';
  
  try {
    pool = new Pool({ connectionString: databaseUrl });
    db = drizzle(pool, { schema });
    
    const testData = await seedScanQRCodeData();
    this.testData = testData;
    
    console.log('✅ Scan QR code test data setup completed');
  } catch (error) {
    console.error('❌ Failed to setup scan QR code test data:', error);
    throw error;
  }
});

After({ tags: '@package-scan-qrcode' }, async function () {
  console.log('🧹 Cleaning up scan QR code test data...');
  try {
    await cleanupScanQRCodeData();
    this.testData = {};
    
    // Nettoyer les fichiers QR temporaires si ils existent
    const tempDir = path.join(process.cwd(), 'test', 'temp');
    try {
      const files = await fs.readdir(tempDir);
      const qrFiles = files.filter(file => file.startsWith('qr-') && file.endsWith('.png'));
      
      for (const file of qrFiles) {
        await fs.unlink(path.join(tempDir, file));
        console.log(`🗑️ Cleaned temp QR file: ${file}`);
      }
    } catch (tempCleanError) {
      console.warn(`⚠️ Could not clean temp directory: ${tempCleanError.message}`);
    }
    
    // Fermer la connexion DB
    if (pool) {
      await pool.end();
    }
    
    console.log('✅ Scan QR code test data cleanup completed');
  } catch (error) {
    console.error('❌ Failed to cleanup scan QR code test data:', error);
  }
});