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
