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
    console.log('🔧 HOOKS: Connecting to database:', databaseUrl.replace(/:[^:]*@/, ':***@'));
    
    pool = new Pool({
      connectionString: databaseUrl,
    });
    
    db = drizzle(pool, { schema });
    
    // Test the connection
    await pool.query('SELECT 1');
    console.log('✅ Test PostgreSQL database connected successfully');
    console.log('📄 Database URL:', databaseUrl.replace(/:[^:]*@/, ':***@'));
    
    console.log('🔧 HOOKS: Testing initial relay points count...');
    const initialCount = await db.select().from(schema.relayPoints);
    console.log('🔧 HOOKS: Initial relay points in DB:', initialCount.length);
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

// Utility function to cleanup relay point data
async function cleanupRelayPointData() {
  try {
    await db.delete(schema.relayPoints);
    console.log('✅ Relay point data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up relay point data:', error);
  }
}

// Utility function to cleanup transporter data
async function cleanupTransporterData() {
  try {
    await db.delete(schema.transporters);
    console.log('✅ Transporter data cleaned successfully');
  } catch (error) {
    console.error('❌ Failed to clean up transporter data:', error);
  }
}

// Utility function to seed relay point test data
async function seedRelayPointData() {
  try {
    console.log('🌱 HOOKS: Starting relay point seeding...');
    
    // Clean first
    await cleanupRelayPointData();
    
    console.log('🌱 HOOKS: About to insert relay points into database...');
    
    // Insert test relay points - use FIXED IDs that match test scenarios
    // relay_point_representative1 = userId 8, relay_point_representative2 would be 9, etc.
    const insertedRelayPoints = await db.insert(schema.relayPoints).values([
      {
        representantId: '8', // relay_point_representative1 from userCache.json
        name: 'Tabac de la République',
        address: '123 Rue de la République, 75011 Paris',
        latitude: '48.8566',
        longitude: '2.3522',
        capacityWeightGrams: 20000, // 20kg
        capacityHeightCm: 50,       // 50cm
        capacityWidthCm: 50,        // 50cm
        contactPerson: 'Marie Dupont',
        contactPhone: '01 23 45 67 89',
        contactEmail: 'contact@tabac-republique.fr',
        status: 'active',
        openingHours: 'Lu-Ve: 8h-19h, Sa: 9h-17h',
        specialInstructions: 'Sonner à l\'entrée de service'
      },
      {
        representantId: '8', // Also managed by relay_point_representative1
        name: 'Épicerie du Centre',
        address: '45 Avenue du Centre, 75010 Paris',
        latitude: '48.8700',
        longitude: '2.3600',
        capacityWeightGrams: 15000, // 15kg
        capacityHeightCm: 40,       // 40cm
        capacityWidthCm: 40,        // 40cm
        contactPerson: 'Jean Martin',
        contactPhone: '01 98 76 54 32',
        status: 'active',
        openingHours: 'Lu-Sa: 9h-20h'
      },
      {
        representantId: '1', // Admin user can manage relay points
        name: 'Bureau de Poste Lyon',
        address: '789 Rue de Lyon, 69001 Lyon',
        latitude: '45.7640',
        longitude: '4.8357',
        capacityWeightGrams: 30000, // 30kg
        capacityHeightCm: 60,       // 60cm
        capacityWidthCm: 60,        // 60cm
        contactPerson: 'Sophie Legrand',
        status: 'active'
      },
      {
        representantId: '1', // Admin user 
        name: 'Relais Express Châtelet',
        address: '1 Place du Châtelet, 75001 Paris',
        latitude: '48.8606',
        longitude: '2.3376',
        capacityWeightGrams: 35000, // 35kg
        capacityHeightCm: 70,       // 70cm
        capacityWidthCm: 70,        // 70cm
        contactPerson: 'Pierre Durand',
        contactPhone: '01 42 33 44 55',
        status: 'active',
        openingHours: 'Lu-Ve: 7h-21h, Sa-Di: 9h-19h',
        specialInstructions: 'Accès par l\'entrée principale'
      },
      {
        representantId: '8', // relay_point_representative1
        name: 'Point Relais Douala Centre',
        address: 'Boulevard de la Liberté, Douala',
        latitude: '4.0511',
        longitude: '9.7679',
        capacityWeightGrams: 25000, // 25kg
        capacityHeightCm: 60,       // 60cm
        capacityWidthCm: 60,        // 60cm
        contactPerson: 'Jean Baptiste',
        contactPhone: '+237 1 23 45 67 89',
        status: 'active',
        openingHours: 'Lu-Sa: 8h-18h'
      }
    ]).returning();
    
    console.log('🌱 HOOKS: Successfully inserted', insertedRelayPoints.length, 'relay points');
    console.log('🌱 HOOKS: First inserted relay point:', {
      id: insertedRelayPoints[0]?.id,
      name: insertedRelayPoints[0]?.name,
      address: insertedRelayPoints[0]?.address,
      status: insertedRelayPoints[0]?.status
    });
    
    // Verify the data is actually in the database
    const verificationCount = await db.select().from(schema.relayPoints);
    console.log('🌱 HOOKS: Database verification - total relay points in DB:', verificationCount.length);
    
    console.log('✅ Relay point test data seeded successfully (use API to access)');
  } catch (error) {
    console.error('❌ Failed to seed relay point data:', error);
    throw error;
  }
}

// Utility function to seed transporter test data
async function seedTransporterData() {
  try {
    console.log('🌱 HOOKS: Starting transporter seeding...');
    
    // Clean first
    await cleanupTransporterData();
    
    console.log('🌱 HOOKS: About to insert transporters into database...');
    
    // Insert test transporters - use real user IDs from userCache.json
    // transporter1 = userId 6, transporter2 = userId 7
    const insertedTransporters = await db.insert(schema.transporters).values([
      {
        representantId: '6', // transporter1 from userCache.json
        name: 'Transport Express Paris',
        type: 'MOTO',
        capacityWeight: 5000,    // 5kg
        capacityHeight: '40cm',  
        capacityWidth: '30cm',   
        zones: 'Paris, Île-de-France',
        phoneNumber: '01 23 45 67 89',
        email: 'transporter1@lebonplan.cm',
        licenseNumber: 'MOTO123456',
        vehicleInfo: 'Yamaha MT-07, noir, plaque: AB-123-CD',
        status: 'LIBRE',
        currentLocation: 'Paris 15ème',
        isAvailable: true
      },
      {
        representantId: '7', // transporter2 from userCache.json
        name: 'Taxi Livraison Lyon',
        type: 'TAXI',
        capacityWeight: 15000,   // 15kg
        capacityHeight: '50cm',  
        capacityWidth: '40cm',   
        zones: 'Lyon, Rhône-Alpes',
        phoneNumber: '04 78 90 12 34',
        email: 'transporter2@lebonplan.cm',
        licenseNumber: 'TAXI789012',
        vehicleInfo: 'Renault Clio, blanc, plaque: EF-456-GH',
        status: 'LIBRE',
        currentLocation: 'Lyon Centre',
        isAvailable: true
      }
    ]).returning();
    
    console.log('🌱 HOOKS: Successfully inserted', insertedTransporters.length, 'transporters');
    console.log('🌱 HOOKS: First inserted transporter:', {
      id: insertedTransporters[0]?.id,
      name: insertedTransporters[0]?.name,
      representantId: insertedTransporters[0]?.representantId,
      status: insertedTransporters[0]?.status
    });
    
    // Verify the data is actually in the database
    const verificationCount = await db.select().from(schema.transporters);
    console.log('🌱 HOOKS: Database verification - total transporters in DB:', verificationCount.length);
    
    console.log('✅ Transporter test data seeded successfully');
  } catch (error) {
    console.error('❌ Failed to seed transporter data:', error);
    throw error;
  }
}

// Clean up before critical tests that need clean state
Before({ tags: '@critical' }, async function () {
  console.log('🧹 Cleaning up before critical logistics test...');
  await cleanupPackageData();
});

// Clean up before package-related tests AND seed relay points
Before({ tags: '@package' }, async function () {
  console.log('🧹 Cleaning up package data before test...');
  await cleanupPackageData();
  await seedRelayPointData(); // Ensure relay points exist for package creation
});

// Clean up before qrcode-related tests
Before({ tags: '@qrcode' }, async function () {
  console.log('🧹 Cleaning up before QR code test...');
  await cleanupPackageData();
});

// Clean up before tracking-related tests AND seed relay points
Before({ tags: '@tracking' }, async function () {
  console.log('🧹 Cleaning up before tracking test...');
  await cleanupPackageData();
  await seedRelayPointData(); // Ensure relay points exist for package creation
});

// Clean up before delivery-related tests AND seed relay points and transporters
Before({ tags: '@delivery' }, async function () {
  console.log('🧹 Cleaning up before delivery test...');
  await cleanupDeliveryData();
  await cleanupPackageData();
  await seedRelayPointData(); // Ensure relay points exist for package creation
  await seedTransporterData(); // Ensure transporters exist for multi-actor tests
});

// Clean up before integration tests AND seed all necessary data
Before({ tags: '@integration' }, async function () {
  console.log('🧹 Comprehensive cleanup before integration test...');
  
  try {
    await cleanupDeliveryData();
    await cleanupPackageData();
    await seedRelayPointData(); // Ensure relay points exist for integration tests
    await seedTransporterData(); // Ensure transporters exist for integration tests
    console.log('✅ Comprehensive integration test cleanup and seeding completed');
  } catch (error) {
    console.error('❌ Failed to perform comprehensive cleanup:', error);
  }
});

// Seed relay points before relay-point tests
Before({ tags: '@relay-point' }, async function () {
  console.log('🌱 Seeding relay point data for tests...');
  await seedRelayPointData();
});

// Seed transporters before transporter tests
Before({ tags: '@transporter' }, async function () {
  console.log('🌱 Seeding transporter data for tests...');
  await seedTransporterData();
});

// Seed both relay points and transporters before multi-actor tests
Before({ tags: '@multi-actor' }, async function () {
  console.log('🌱 Seeding multi-actor data for tests...');
  await seedRelayPointData();
  await seedTransporterData();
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