import { z } from 'zod';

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
  promo_marquee_enabled: z.boolean(),
  promo_marquee_messages: z.array(z.string().min(1)).min(1),
  promo_first_purchase_banner_title: z.string().min(1),
  promo_first_purchase_banner_subtitle: z.string().min(1),
  promo_first_purchase_banner_compact_text: z.string().min(1),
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
    }
    return { valid: true }; // Si pas de schema, on accepte
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { valid: false, error: error.issues[0]?.message || 'Validation error' };
    }
    return { valid: false, error: 'Validation error' };
  }
};
