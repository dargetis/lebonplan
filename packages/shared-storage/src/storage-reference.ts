export interface ParsedStorageReference {
  disk: string;
  path: string;
}

export function buildStorageReference(disk: string, path: string): string {
  return `${disk}:${path.replace(/^\/+/, '')}`;
}

export function parseStorageReference(reference: string): ParsedStorageReference | null {
  const separatorIndex = reference.indexOf(':');
  if (separatorIndex <= 0 || separatorIndex === reference.length - 1) {
    return null;
  }

  return {
    disk: reference.slice(0, separatorIndex),
    path: reference.slice(separatorIndex + 1).replace(/^\/+/, ''),
  };
}
