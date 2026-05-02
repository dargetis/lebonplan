import { AuthPayload } from '../interfaces/auth-payload.interface';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isAuthPayload(value: unknown): value is AuthPayload {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'number' &&
    typeof value.email === 'string' &&
    Array.isArray(value.roles) &&
    value.roles.every((role) => typeof role === 'string') &&
    value.purpose === 'auth'
  );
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
