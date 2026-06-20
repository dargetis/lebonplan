export const DEFAULT_FIRST_PURCHASE_BANNER_TITLE =
  '{{amount}} FCFA offerts pour votre premier achat !';

export const DEFAULT_FIRST_PURCHASE_BANNER_SUBTITLE =
  'Le bonus est crédité sur votre solde après réception de la commande, puis utilisable pour vos prochains achats.';

export const DEFAULT_FIRST_PURCHASE_BANNER_COMPACT_TEXT =
  '{{amount}} FCFA offerts sur votre premier achat, crédités après réception.';

const normalizeLabel = (value: number): string =>
  Math.max(0, Math.floor(value)).toLocaleString('fr-FR');

export function resolveFirstPurchaseBannerText(
  raw: unknown,
  amountFcfa: number,
  minOrderFcfa: number,
  fallback: string,
): string {
  const template = typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : fallback;
  const amountLabel = normalizeLabel(amountFcfa);
  const minOrderLabel = normalizeLabel(minOrderFcfa);

  return template
    .replace(/\{\{\s*amount\s*\}\}/gi, amountLabel)
    .replace(/\{\{\s*min_order\s*\}\}/gi, minOrderLabel)
    .replace(/\{\{\s*minOrder\s*\}\}/gi, minOrderLabel);
}
