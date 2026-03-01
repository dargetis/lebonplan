import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../schema';

/**
 * Seed initial settings for logistics pricing
 * Ces valeurs peuvent être override par les variables d'environnement
 */
export async function seedInitialSettings(db: NodePgDatabase<typeof schema>) {
  const { settings } = schema;

  const initialSettings = [
    {
      key: 'INTRA_CITY_PRICE_TIERS_FCFA',
      value: JSON.stringify([
        { minWeightGrams: 0, maxWeightGrams: 1000, pricePerKm: 150 },
        { minWeightGrams: 1000, maxWeightGrams: 3000, pricePerKm: 200 },
        { minWeightGrams: 3000, maxWeightGrams: 5000, pricePerKm: 250 },
        { minWeightGrams: 5000, maxWeightGrams: 10000, pricePerKm: 300 },
        { minWeightGrams: 10000, maxWeightGrams: null, pricePerKm: 350 }
      ]),
      description: 'Paliers de prix par km pour livraisons intra-ville (JSON)',
      category: 'pricing',
      priority: 0,
      isActive: true
    },
    {
      key: 'GOOGLE_MAPS_API_KEY',
      value: '',
      description: 'Clé API Google Maps (Geocoding + Distance Matrix)',
      category: 'google',
      priority: 0,
      isActive: true
    },
    {
      key: 'GOOGLE_GEOCODING_CACHE_TTL_DAYS',
      value: '30',
      description: 'Durée de cache pour résultats Geocoding (jours)',
      category: 'google',
      priority: 0,
      isActive: true
    },
    {
      key: 'GOOGLE_DISTANCE_MATRIX_CACHE_TTL_DAYS',
      value: '7',
      description: 'Durée de cache pour résultats Distance Matrix (jours)',
      category: 'google',
      priority: 0,
      isActive: true
    },
    {
      key: 'USE_HAVERSINE_FALLBACK',
      value: 'true',
      description: 'Utiliser Haversine si quota Google dépassé',
      category: 'distance',
      priority: 0,
      isActive: true
    }
  ];

  console.log('🌱 Seeding initial settings...');

  for (const setting of initialSettings) {
    try {
      await db.insert(settings).values(setting).onConflictDoNothing();
      console.log(`✅ Seeded: ${setting.key}`);
    } catch (error) {
      console.error(`❌ Error seeding ${setting.key}:`, error);
    }
  }

  console.log('✨ Initial settings seeded successfully');
}
