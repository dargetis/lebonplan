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
let testPackageId4: string; // packageForTransporter - étape transporter pickup
let testRelayPointId1: string;
let testRelayPointId2: string;
let testRelayPointId3: string; // Pour le transporteur
let testDeliveryId1: string;
let testDeliveryId2: string;
let testDeliveryId3: string;
let testDeliveryId4: string;

async function cleanupScanQRCodeData() {
  try {
    // Clean up in reverse order of dependencies
    await db.delete(schema.deliverySteps);
    await db.delete(schema.deliveries);
    await db.delete(schema.packages);
    await db.delete(schema.relayPoints);
    await db.delete(schema.transporters);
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
  testPackageId4 = uuidv4();
  testRelayPointId1 = uuidv4();
  testRelayPointId2 = uuidv4();
  testRelayPointId3 = uuidv4();
  testDeliveryId1 = uuidv4();
  testDeliveryId2 = uuidv4();
  testDeliveryId3 = uuidv4();
  testDeliveryId4 = uuidv4();

  // Clean d'abord
  await cleanupScanQRCodeData();

  // 1. Créer les points relais nécessaires
  const relayPointsData = [
    {
      id: testRelayPointId1,
      representantId: '8', // userId relay_point_representative1 from userCache.json
      name: 'Point Relais Central Scan',
      address: '123 Rue du Commerce, Douala',
      city: 'Douala',
      latitude: '4.0511',
      longitude: '9.7679',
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
      city: 'Douala',
      latitude: '4.0611',
      longitude: '9.7779',
      status: 'active' as const,
      capacityWeightGrams: 20000,
      capacityHeightCm: 70,
      capacityWidthCm: 60
    },
    {
      id: testRelayPointId3,
      representantId: '8', // userId relay_point_representative1 from userCache.json
      name: 'Point Relais Transporteur',
      address: '789 Boulevard du Transport, Douala',
      city: 'Douala',
      latitude: '4.0711',
      longitude: '9.7879',
      status: 'active' as const,
      capacityWeightGrams: 25000,
      capacityHeightCm: 80,
      capacityWidthCm: 70
    }
  ];

  for (const relayPointData of relayPointsData) {
    await db.insert(schema.relayPoints).values(relayPointData);
  }

  // 1.5. Créer les transporteurs nécessaires
  const transporter1Id = uuidv4();
  const transportersData = [
    {
      id: transporter1Id,
      representantId: '6', // userId transporter1 from userCache.json
      name: 'Transporteur Express Douala',
      type: 'MOTO' as const,
      capacityWeightGrams: 10000, // 10kg en grammes
      capacityHeightCm: 50,
      capacityWidthCm: 40,
      zones: 'Douala, Yaoundé',
      phoneNumber: '+237650123456',
      email: 'transporter1@lebonplan.cm',
      licenseNumber: 'TRP-2024-001',
      vehicleInfo: 'Moto Yamaha 125cc, Plaque: LT-001-CM',
      status: 'LIBRE' as const,
      currentLocation: 'Hub Central Douala',
      isAvailable: true
    },
    {
      id: uuidv4(),
      representantId: '7', // userId transporter2 from userCache.json
      name: 'Transporteur Rapide Yaoundé',
      type: 'TAXI' as const,
      capacityWeightGrams: 25000, // 25kg en grammes
      capacityHeightCm: 80,
      capacityWidthCm: 60,
      zones: 'Yaoundé, Douala',
      phoneNumber: '+237651234567',
      email: 'transporter2@lebonplan.cm',
      licenseNumber: 'TRP-2024-002',
      vehicleInfo: 'Toyota Corolla, Plaque: YA-002-CM',
      status: 'LIBRE' as const,
      currentLocation: 'Hub Central Yaoundé',
      isAvailable: true
    }
  ];

  for (const transporterData of transportersData) {
    await db.insert(schema.transporters).values(transporterData);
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
    status: 'CREATED' as const // L'état opérationnel est porté par delivery/deliverySteps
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

  // Package 4: Pour test de transporteur (étape de collecte par transporteur)
  const packageForTransporter = {
    id: testPackageId4,
    code: 'LBP-20250816-TRANS001',
    orderId: 'order-trans-001',
    sellerId: '3', // userId seller1 from userCache.json
    buyerId: '2', // userId buyer1 from userCache.json
    finalRelayPointId: testRelayPointId1, // Point relais final pour l'acheteur
    initialRelayPointId: testRelayPointId3, // Point relais initial pour dépôt vendeur
    weightGrams: 3500,
    heightCm: 30,
    widthCm: 35,
    description: 'Package for transporter pickup test',
    qrCodePath: null, // Laisser null pour génération automatique
    status: 'CREATED' as const // L'état opérationnel est porté par delivery/deliverySteps
  };

  await db.insert(schema.packages).values(packageForTransporter);

  // 3. Créer les deliveries associées
  const deliveries = [
    {
      id: testDeliveryId1,
      packageId: packageForSeller1.id,
      status: 'in_progress' as const, // Livraison en cours - étape seller deposit
      estimatedEnd: null
    },
    {
      id: testDeliveryId2,
      packageId: packageAtRelayPoint.id,
      status: 'in_progress' as const, // Livraison en cours - étape relay reception
      estimatedEnd: null
    },
    {
      id: testDeliveryId3,
      packageId: packageForRegeneration.id,
      status: 'in_progress' as const,
      estimatedEnd: null
    },
    {
      id: testDeliveryId4,
      packageId: packageForTransporter.id,
      status: 'in_progress' as const, // Livraison en cours - étape transporter pickup
      estimatedEnd: null
    }
  ];

  await db.insert(schema.deliveries).values(deliveries);

  // 4. Créer les étapes de livraison (delivery steps) pour simuler les workflows
  
  // Générer les IDs des steps à l'avance pour les références
  const sellerDepositStepId = uuidv4();
  const relayReceptionStepId = uuidv4();
  const regenStepId = uuidv4();
  const transporterPickupStepId = uuidv4();
  
  // Étape 1: Package1 - Relay point reception step (active, prêt pour scan par relay representative)
  const buyerPickupStep1Id = uuidv4();
  const relayReceptionStep1 = {
    id: sellerDepositStepId,
    deliveryId: testDeliveryId1,
    previousStepId: null,
    nextStepId: buyerPickupStep1Id, // Étape suivante = récupération acheteur
    handlerType: 'SELLER' as const,
    handlerId: '3', // userId seller1 from userCache.json
    recipientType: 'RELAY_POINT' as const,
    recipientId: testRelayPointId1, // UUID du relay point
    isMandatory: true,
    description: 'Réception du package au point relais après dépôt vendeur',
    relayPointId: testRelayPointId1,
    customLocation: null, // Explicit null for default
    status: 'active' as const // Étape courante - prête pour scan
  };

  // Étape 1b: Package1 - Buyer pickup (final step)
  const buyerPickupStep1 = {
    id: buyerPickupStep1Id,
    deliveryId: testDeliveryId1,
    previousStepId: sellerDepositStepId,
    nextStepId: null, // Dernière étape
    handlerType: 'RELAY_POINT' as const, // Le point relais donne à l'acheteur
    handlerId: '8', // userId relay_point_representative1 from userCache.json
    recipientType: 'BUYER' as const, // L'acheteur reçoit (étape finale)
    recipientId: '2', // userId buyer1 from userCache.json
    isMandatory: true,
    description: 'Récupération du package par l\'acheteur au point relais',
    relayPointId: testRelayPointId1,
    customLocation: null,
    status: 'pending' as const
  };

  // Insert both steps at once to avoid foreign key constraint violations
  await db.insert(schema.deliverySteps).values([relayReceptionStep1, buyerPickupStep1]);

  // Étape 2: Package2 - Relay point reception step (active, prêt pour scan par relay representative)
  const buyerPickupStep2Id = uuidv4();
  const relayReceptionStep = {
    id: relayReceptionStepId,
    deliveryId: testDeliveryId2,
    previousStepId: null, // Précédente étape (seller deposit) déjà complétée
    nextStepId: buyerPickupStep2Id, // Étape suivante = récupération acheteur
    handlerType: 'RELAY_POINT' as const,
    handlerId: '8', // userId relay_point_representative1 from userCache.json
    recipientType: 'RELAY_POINT' as const,
    recipientId: testRelayPointId2, // UUID du relay point
    isMandatory: true,
    description: 'Réception du package au point relais',
    relayPointId: testRelayPointId2,
    customLocation: null,
    status: 'active' as const // Étape courante - prête pour scan
  };

  // Étape 2b: Package2 - Buyer pickup (final step)
  const buyerPickupStep2 = {
    id: buyerPickupStep2Id,
    deliveryId: testDeliveryId2,
    previousStepId: relayReceptionStepId,
    nextStepId: null, // Dernière étape
    handlerType: 'RELAY_POINT' as const, // Le point relais donne à l'acheteur
    handlerId: '8', // userId relay_point_representative1 from userCache.json
    recipientType: 'BUYER' as const, // L'acheteur reçoit (étape finale)
    recipientId: '2', // userId buyer1 from userCache.json
    isMandatory: true,
    description: 'Récupération du package par l\'acheteur au point relais',
    relayPointId: testRelayPointId2,
    customLocation: null,
    status: 'pending' as const
  };

  // Insert both steps at once to avoid foreign key constraint violations
  await db.insert(schema.deliverySteps).values([relayReceptionStep, buyerPickupStep2]);

  // Étape 3: Package3 - Pour régénération
  const buyerPickupStep3Id = uuidv4();
  const regenStep = {
    id: regenStepId,
    deliveryId: testDeliveryId3,
    previousStepId: null,
    nextStepId: buyerPickupStep3Id, // Étape suivante = récupération acheteur
    handlerType: 'SELLER' as const,
    handlerId: '3', // userId seller1 from userCache.json
    recipientType: 'RELAY_POINT' as const,
    recipientId: testRelayPointId1, // UUID du relay point
    isMandatory: true,
    description: 'Étape pour test de régénération QR',
    relayPointId: testRelayPointId1,
    customLocation: null,
    status: 'active' as const
  };

  // Étape 3b: Package3 - Buyer pickup (final step)
  const buyerPickupStep3 = {
    id: buyerPickupStep3Id,
    deliveryId: testDeliveryId3,
    previousStepId: regenStepId,
    nextStepId: null, // Dernière étape
    handlerType: 'RELAY_POINT' as const, // Le point relais donne à l'acheteur
    handlerId: '8', // userId relay_point_representative1 from userCache.json
    recipientType: 'BUYER' as const, // L'acheteur reçoit (étape finale)
    recipientId: '2', // userId buyer1 from userCache.json
    isMandatory: true,
    description: 'Récupération du package par l\'acheteur au point relais',
    relayPointId: testRelayPointId1,
    customLocation: null,
    status: 'pending' as const
  };

  // Insert both steps at once to avoid foreign key constraint violations
  await db.insert(schema.deliverySteps).values([regenStep, buyerPickupStep3]);

  // Define all IDs for the transporter workflow (Package4)
  const relayReceptionStepForTransporterId = uuidv4();
  const transporterDeliveryStepId = uuidv4();
  const buyerPickupStep4Id = uuidv4();

  // Étape 4a: Package4 - Relay point reception step (completed, vendeur déjà déposé)
  const relayReceptionStepForTransporter = {
    id: relayReceptionStepForTransporterId,
    deliveryId: testDeliveryId4,
    previousStepId: null,
    nextStepId: transporterPickupStepId, // Étape suivante = collecte transporteur
    handlerType: 'SELLER' as const,
    handlerId: '3', // userId seller1 from userCache.json
    recipientType: 'RELAY_POINT' as const,
    recipientId: testRelayPointId3, // UUID du relay point
    isMandatory: true,
    description: 'Dépôt du package au point relais par le vendeur',
    relayPointId: testRelayPointId3,
    customLocation: null,
    status: 'completed' as const // Déjà complétée
  };

  // Étape 4b: Package4 - Transporter pickup step (active, prêt pour scan par transporteur)
  const transporterPickupStep = {
    id: transporterPickupStepId,
    deliveryId: testDeliveryId4,
    previousStepId: relayReceptionStepForTransporterId, // Précédente étape (relay reception) complétée
    nextStepId: transporterDeliveryStepId, // Étape suivante = livraison au point relais final
    handlerType: 'RELAY_POINT' as const, // Le point relais donne au transporteur
    handlerId: '8', // userId relay_point_representative1 from userCache.json
    recipientType: 'TRANSPORTER' as const, // Le transporteur reçoit
    recipientId: transporter1Id, // ID de l'entité transporteur
    isMandatory: true,
    description: 'Collecte du package par le transporteur au point relais initial',
    relayPointId: testRelayPointId3, // Point relais initial
    customLocation: null,
    status: 'active' as const // Étape courante - prête pour scan
  };

  // Étape 4c: Package4 - Transporter delivery to final relay point (pending)
  const transporterDeliveryStep = {
    id: transporterDeliveryStepId,
    deliveryId: testDeliveryId4,
    previousStepId: transporterPickupStepId,
    nextStepId: buyerPickupStep4Id, // Étape suivante = récupération acheteur
    handlerType: 'TRANSPORTER' as const, // Le transporteur livre
    handlerId: '6', // userId transporter1 from userCache.json (représentant)
    recipientType: 'RELAY_POINT' as const, // Le point relais final reçoit
    recipientId: testRelayPointId1, // Point relais final de l'acheteur (différent de l'initial)
    isMandatory: true,
    description: 'Livraison du package au point relais final pour récupération acheteur',
    relayPointId: testRelayPointId1, // Point relais final
    customLocation: null,
    status: 'pending' as const // Étape suivante, pas encore active
  };

  // Étape 4d: Package4 - Buyer pickup (final step for package delivery)
  const buyerPickupStep4 = {
    id: buyerPickupStep4Id,
    deliveryId: testDeliveryId4,
    previousStepId: transporterDeliveryStepId,
    nextStepId: null, // Dernière étape
    handlerType: 'RELAY_POINT' as const, // Le point relais donne à l'acheteur
    handlerId: '8', // userId relay_point_representative1 from userCache.json
    recipientType: 'BUYER' as const, // L'acheteur reçoit (étape finale)
    recipientId: '2', // userId buyer1 from userCache.json
    isMandatory: true,
    description: 'Récupération du package par l\'acheteur au point relais final',
    relayPointId: testRelayPointId1, // Point relais final
    customLocation: null,
    status: 'pending' as const
  };

  // Insert all 4 steps at once to avoid foreign key constraint violations
  await db.insert(schema.deliverySteps).values([
    relayReceptionStepForTransporter, 
    transporterPickupStep, 
    transporterDeliveryStep, 
    buyerPickupStep4
  ]);


  console.log('✅ Scan QR code test data seeded successfully');
  
  return {
    // Variables pour les scénarios de test
    packageForSeller1: testPackageId1,
    packageTrackingCode: packageForSeller1.code,
    packageAtRelayPoint: testPackageId2,
    packageAtRelayPointCode: packageAtRelayPoint.code,
    packageForRegeneration: testPackageId3,
    packageRegenerationCode: packageForRegeneration.code,
    packageForTransporter: testPackageId4,
    packageTransporterCode: packageForTransporter.code,
    buyerPickupStep1Id: buyerPickupStep1Id, // Pour simuler l'étape finale buyer
    relayPointId1: testRelayPointId1,
    relayPointId2: testRelayPointId2,
    relayPointId3: testRelayPointId3,
    
    // QR codes pour tests d'erreur - maintenant en valeur directe dans la feature
    
    // Données pour validation
    sellerUserId: '3',
    buyerUserId: '2',
    relayRepresentativeUserId: '8',
    transporterUserId: '6'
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
