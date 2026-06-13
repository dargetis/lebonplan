export const DEFAULT_PROMO_MARQUEE_MESSAGES = [
  '🎁 {{amount}} FCFA offerts pour votre 1er achat',
  '💸 Crédités sur votre solde après réception',
  '🛍️ Réutilisables sur vos prochains achats',
  '🔒 Paiement 100% sécurisé',
];

export function parsePromoMarqueeMessages(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter((item) => item.length > 0);
  }

  if (typeof raw === 'string' && raw.trim().length > 0) {
    if (raw.trim().startsWith('[')) {
      try {
        return parsePromoMarqueeMessages(JSON.parse(raw));
      } catch {
        return [];
      }
    }

    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  return [];
}

export function resolvePromoMarqueeMessages(
  raw: unknown,
  amountFcfa: number,
): string[] {
  const parsed = parsePromoMarqueeMessages(raw);
  const messages = parsed.length > 0 ? parsed : DEFAULT_PROMO_MARQUEE_MESSAGES;
  const amountLabel = Math.max(0, Math.floor(amountFcfa)).toLocaleString('fr-FR');

  return messages.map((message) =>
    message.replace(/\{\{\s*amount\s*\}\}/gi, amountLabel),
  );
}
