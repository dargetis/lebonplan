/**
 * Formate une clé de setting en label lisible
 * Ex: payment_attempt_window_minutes -> Payment Attempt Window Minutes
 */
const SETTING_LABELS: Record<string, string> = {
  promo_marquee_enabled: 'Barre publicitaire défilante',
  promo_marquee_messages: 'Textes de la barre publicitaire',
  promo_first_purchase_enabled: 'Bonus 1er achat activé',
  promo_first_purchase_amount: 'Montant bonus 1er achat',
  promo_first_purchase_min_order: 'Commande minimum bonus 1er achat',
  promo_first_purchase_expiry_days: 'Expiration bonus 1er achat (jours)',
  promo_first_purchase_banner_title: 'Titre bannière bonus 1er achat',
  promo_first_purchase_banner_subtitle: 'Sous-titre bannière bonus 1er achat',
  promo_first_purchase_banner_compact_text: 'Texte compact bannière bonus 1er achat',
};

export const formatSettingLabel = (key: string): string => {
  if (SETTING_LABELS[key]) {
    return SETTING_LABELS[key];
  }

  return key
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};
