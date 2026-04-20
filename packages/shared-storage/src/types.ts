import type { Readable } from 'node:stream';

export type DiskDriver = 'local' | 's3';
export type DiskVisibility = 'public' | 'private';

export interface LocalDiskConfig {
  name: string;
  driver: 'local';
  root: string;
  visibility: DiskVisibility;
  publicMount?: string;
  baseUrl?: string;
}

export interface S3DiskConfig {
  name: string;
  driver: 's3';
  bucket: string;
  prefix?: string;
  visibility: DiskVisibility;
  endpoint: string;
  port?: number;
  useSSL?: boolean;
  region?: string;
  accessKey: string;
  secretKey: string;
  publicBaseUrl?: string;
  autoCreateBucket?: boolean;
}

export type DiskConfig = LocalDiskConfig | S3DiskConfig;

export interface WriteFileOptions {
  contentType?: string;
  visibility?: DiskVisibility;
}

export interface StoredFileInfo {
  path: string;
  reference: string;
  visibility: DiskVisibility;
  contentType?: string;
}

export interface FileDownloadPayload {
  content: Buffer;
  contentType: string;
}

export interface StorageDisk {
  readonly name: string;
  readonly driver: DiskDriver;
  readonly visibility: DiskVisibility;
  ensureReady(): Promise<void>;
  write(path: string, body: Buffer | string | Readable, options?: WriteFileOptions): Promise<StoredFileInfo>;
  read(path: string): Promise<FileDownloadPayload>;
  delete(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  publicUrl(path: string): string;
  temporaryUrl?(path: string, expiresInSeconds?: number): Promise<string>;
  getAbsolutePath?(path: string): string;
}
