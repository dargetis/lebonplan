/**
 * Normalise une valeur de formulaire (multipart ou JSON) en entier positif optionnel.
 * Les valeurs vides, nulles ou ≤ 0 deviennent `undefined` (champ non renseigné).
 */
export function toOptionalPositiveInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const parsed =
    typeof value === 'number' ? value : Number.parseInt(String(value).trim(), 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return undefined;
  }

  return parsed;
}
