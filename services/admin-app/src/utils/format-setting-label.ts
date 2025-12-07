/**
 * Formate une clé de setting en label lisible
 * Ex: payment_attempt_window_minutes -> Payment Attempt Window Minutes
 */
export const formatSettingLabel = (key: string): string => {
  return key
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
};
