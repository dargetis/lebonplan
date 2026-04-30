import { z } from 'zod';

/**
 * Schéma pour un palier de prix (PriceTier)
 */
export const priceTierSchema = z.object({
  minWeightGrams: z.number().min(0),
  maxWeightGrams: z.number().nullable(),
  pricePerKm: z.number().positive(),
});

export type PriceTier = z.infer<typeof priceTierSchema>;

/**
 * Schéma pour la liste des paliers de prix
 */
export const priceTiersSchema = z.array(priceTierSchema).min(1).refine(
  (tiers) => {
    // Règle 1: Premier tier doit commencer à 0
    if (tiers[0].minWeightGrams !== 0) return false;

    // Règle 2: Pas de gaps ni overlaps
    for (let i = 0; i < tiers.length - 1; i++) {
      if (tiers[i].maxWeightGrams !== tiers[i + 1].minWeightGrams) return false;
    }

    // Règle 3: Seul le dernier tier peut avoir maxWeightGrams: null
    for (let i = 0; i < tiers.length - 1; i++) {
      if (tiers[i].maxWeightGrams === null) return false;
    }

    // Règle 4: Le dernier tier doit avoir maxWeightGrams: null
    if (tiers[tiers.length - 1].maxWeightGrams !== null) return false;

    return true;
  },
  {
    message: 'Invalid price tiers structure',
  }
);

/**
 * Schémas pour les settings Payments
 */
export const paymentsSettingsSchemas = {
  platform_commission_rate: z.number().min(0).max(1),
  max_payment_attempts: z.number().int().min(1).max(100),
  payment_attempt_window_minutes: z.number().int().min(1),
  default_payment_timeout_minutes: z.number().int().min(1),
  webhook_retry_attempts: z.number().int().min(0).max(10),
  orange_payment_enabled: z.boolean(),
  orange_cashout_enabled: z.boolean(),
  mtn_payment_enabled: z.boolean(),
  mtn_cashout_enabled: z.boolean(),
  // YNOTE Orange credentials
  YNOTE_ORANGE_DIRECT_API_URL: z.string().url(),
  YNOTE_ORANGE_CUSTOMER_KEY: z.string().min(1),
  YNOTE_ORANGE_CUSTOMER_SECRET: z.string().min(1),
  YNOTE_ORANGE_DIRECT_X_AUTH_TOKEN: z.string().min(1),
  YNOTE_ORANGE_DIRECT_CHANNEL_USER_MSISDN: z.string().min(1),
  YNOTE_ORANGE_DIRECT_PIN: z.string().min(1),
  YNOTE_ORANGE_CLIENT_ID: z.string().min(1),
  YNOTE_ORANGE_CLIENT_SECRET: z.string().min(1),
  // YNOTE MTN credentials
  YNOTE_MTN_API_URL: z.string().url(),
  YNOTE_MTN_TOKEN_URL: z.string().url(),
  YNOTE_MTN_CUSTOMER_KEY: z.string().min(1),
  YNOTE_MTN_CUSTOMER_SECRET: z.string().min(1),
  YNOTE_MTN_CLIENT_ID: z.string().min(1),
  YNOTE_MTN_CLIENT_SECRET: z.string().min(1),
};

/**
 * Schémas pour les settings Logistics
 */
export const logisticsSettingsSchemas = {
  INTRA_CITY_PRICE_TIERS_FCFA: priceTiersSchema,
};

/**
 * Helper pour valider un setting selon son service et sa clé
 */
export const validateSetting = (
  service: 'payments' | 'logistics',
  key: string,
  value: any
): { valid: boolean; error?: string } => {
  try {
    if (service === 'payments') {
      const schema = paymentsSettingsSchemas[key as keyof typeof paymentsSettingsSchemas];
      if (schema) {
        schema.parse(value);
        return { valid: true };
      }
    } else if (service === 'logistics') {
      const schema = logisticsSettingsSchemas[key as keyof typeof logisticsSettingsSchemas];
      if (schema) {
        schema.parse(value);
        return { valid: true };
      }
    }
    return { valid: true }; // Si pas de schema, on accepte
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { valid: false, error: error.issues[0]?.message || 'Validation error' };
    }
    return { valid: false, error: 'Validation error' };
  }
};
