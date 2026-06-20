type ConversationReceiverRole = 'BUYER' | 'SELLER';

export const quoteTitle = (title?: string | null): string | null => {
  const value = title?.trim();
  return value ? `« ${value} »` : null;
};

export const summarizeItemNames = (itemNames?: string[] | null): string | null => {
  if (!itemNames || itemNames.length === 0) {
    return null;
  }

  const cleaned = Array.from(
    new Set(
      itemNames
        .map((itemName) => itemName?.trim())
        .filter((itemName): itemName is string => Boolean(itemName)),
    ),
  );

  if (cleaned.length === 0) {
    return null;
  }

  if (cleaned.length === 1) {
    return quoteTitle(cleaned[0]);
  }

  return `${quoteTitle(cleaned[0])} et ${cleaned.length - 1} autre(s) article(s)`;
};

const formatAmountFcfa = (amount?: number | null): string => {
  const safeAmount = typeof amount === 'number' && Number.isFinite(amount) ? amount : 0;
  return `${safeAmount.toLocaleString('fr-FR')} FCFA`;
};

export const buildConversationNotificationMessage = (params: {
  announcementTitle?: string | null;
  receiverRole: ConversationReceiverRole;
}): string => {
  const itemContext = quoteTitle(params.announcementTitle);

  if (params.receiverRole === 'SELLER') {
    return itemContext
      ? `Nouveau message reçu : un acheteur vous a contacté au sujet de ${itemContext}.`
      : 'Nouveau message reçu : un acheteur vous a contacté au sujet de votre annonce.';
  }

  return itemContext
    ? `Nouvelle réponse reçue : le vendeur a répondu à votre message concernant ${itemContext}.`
    : 'Nouvelle réponse reçue : le vendeur a répondu à votre message.';
};

export const buildBuyerPaymentConfirmedMessage = (amount?: number | null): string =>
  `Paiement confirmé : votre paiement de ${formatAmountFcfa(amount)} est sécurisé jusqu'à la réception de votre article.`;

export const buildSellerPaymentReceivedMessage = (params: {
  amount?: number | null;
  itemNames?: string[] | null;
}): string => {
  const itemContext = summarizeItemNames(params.itemNames);

  return itemContext
    ? `Paiement reçu : l'acheteur a payé ${formatAmountFcfa(params.amount)} pour ${itemContext}. Préparez la remise.`
    : `Paiement reçu : l'acheteur a payé ${formatAmountFcfa(params.amount)}. Préparez la remise.`;
};

export const buildSellerSettlementStartedMessage = (): string =>
  "Transaction terminée : l'acheteur a confirmé la réception. Votre paiement est en cours de transfert.";

export const buildSellerSettlementReleasedAfterReviewMessage = (): string =>
  'Transaction finalisée : la période de vérification est terminée. Votre paiement est en cours de transfert.';

export const buildCouponCreatedNotificationMessage = (params: {
  announcementTitle?: string | null;
  finalPriceInFCFA?: number | null;
}): string => {
  const itemContext = quoteTitle(params.announcementTitle);
  const priceLabel =
    typeof params.finalPriceInFCFA === 'number'
      ? `${params.finalPriceInFCFA.toLocaleString('fr-FR')} FCFA`
      : null;

  if (itemContext && priceLabel) {
    return `Nouvelle offre reçue pour ${itemContext} : ${priceLabel}.`;
  }

  if (priceLabel) {
    return `Nouvelle offre reçue : ${priceLabel}.`;
  }

  return 'Nouvelle offre reçue dans votre négociation.';
};

export const buildNegotiationStartedNotificationMessage = (params: {
  announcementTitle?: string | null;
  proposedPriceInFCFA?: number | null;
}): string => {
  const itemContext = quoteTitle(params.announcementTitle);
  const priceLabel =
    typeof params.proposedPriceInFCFA === 'number'
      ? `${params.proposedPriceInFCFA.toLocaleString('fr-FR')} FCFA`
      : null;

  if (itemContext && priceLabel) {
    return `Nouvelle offre reçue pour ${itemContext} : ${priceLabel}.`;
  }

  if (priceLabel) {
    return `Nouvelle offre reçue : ${priceLabel}.`;
  }

  return 'Un acheteur a lance une nouvelle negociation sur votre annonce.';
};

export const buildCouponUpdatedNotificationMessage = (params: {
  announcementTitle?: string | null;
  previousFinalPriceInFCFA?: number | null;
  finalPriceInFCFA?: number | null;
}): string => {
  const itemContext = quoteTitle(params.announcementTitle);
  const previousPriceLabel =
    typeof params.previousFinalPriceInFCFA === 'number'
      ? `${params.previousFinalPriceInFCFA.toLocaleString('fr-FR')} FCFA`
      : null;
  const nextPriceLabel =
    typeof params.finalPriceInFCFA === 'number'
      ? `${params.finalPriceInFCFA.toLocaleString('fr-FR')} FCFA`
      : null;

  if (itemContext && previousPriceLabel && nextPriceLabel) {
    return `Contre-offre reçue pour ${itemContext} : ${previousPriceLabel} -> ${nextPriceLabel}.`;
  }

  if (nextPriceLabel) {
    return `Contre-offre reçue : nouveau prix ${nextPriceLabel}.`;
  }

  return 'Contre-offre reçue dans votre négociation.';
};
