/**
 * Convertit la valeur reçue (string CSV, tableau ou valeur unique)
 * en tableau de chaînes nettoyées.
 */
export function parseToStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return (value as unknown[]).map(String);
  }
  if (typeof value === 'string') {
    return value
      .split(/[;,]/)
      .map((v) => v.trim())
      .filter((v) => v.length);
  }
  return [String(value)];
}
