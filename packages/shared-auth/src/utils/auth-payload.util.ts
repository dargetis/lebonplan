import { AuthPayload } from '../interfaces/auth-payload.interface';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Les JWT peuvent sérialiser l’id utilisateur en nombre ou en chaîne numérique.
 * Sans coercition, la validation échoue → 401 « usage non autorisé » alors que
 * la signature Veridot est valide.
 */
function coerceUserId(id: unknown): number | null {
  if (typeof id === 'number' && Number.isFinite(id)) {
    return id;
  }
  if (typeof id === 'string' && /^\d+$/.test(id)) {
    const n = Number(id);
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

/**
 * Convertit la charge utile vérifiée en AuthPayload normalisé (id numérique).
 */
export function toAuthPayload(value: unknown): AuthPayload | null {
  if (!isRecord(value)) {
    return null;
  }

  const id = coerceUserId(value.id);
  if (id === null) {
    return null;
  }

  if (typeof value.email !== 'string') {
    return null;
  }

  if (
    !Array.isArray(value.roles) ||
    !value.roles.every((role) => typeof role === 'string')
  ) {
    return null;
  }

  if (value.purpose !== 'auth') {
    return null;
  }

  return {
    sub: typeof value.sub === 'string' ? value.sub : String(id),
    id,
    username:
      typeof value.username === 'string' || value.username === null
        ? (value.username as string | null | undefined)
        : undefined,
    email: value.email,
    roles: value.roles as string[],
    purpose: 'auth',
  };
}

/** Préférer {@link toAuthPayload} pour l’assignation à req.user. */
export function isAuthPayload(value: unknown): value is AuthPayload {
  return toAuthPayload(value) !== null;
}

export function parseAudience(
  raw: string | undefined,
  fallback = 'lebonplan-backend',
): string | string[] {
  const value = raw?.trim() || fallback;
  const entries = value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  return entries.length <= 1 ? entries[0] : entries;
}
