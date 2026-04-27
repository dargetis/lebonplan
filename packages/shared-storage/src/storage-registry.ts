import { promises as fs } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { Client as MinioClient } from 'minio';
import {
  buildStorageReference,
} from './storage-reference';
import type {
  DiskConfig,
  DiskVisibility,
  FileDownloadPayload,
  LocalDiskConfig,
  S3DiskConfig,
  StorageDisk,
  StoredFileInfo,
  WriteFileOptions,
} from './types';

async function toBuffer(body: Buffer | string | Readable): Promise<Buffer> {
  if (Buffer.isBuffer(body)) {
    return body;
  }

  if (typeof body === 'string') {
    return Buffer.from(body);
  }

  const chunks: Buffer[] = [];
  for await (const chunk of body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

class LocalStorageDisk implements StorageDisk {
  readonly name: string;
  readonly driver = 'local' as const;
  readonly visibility: DiskVisibility;

  constructor(private readonly config: LocalDiskConfig) {
    this.name = config.name;
    this.visibility = config.visibility;
  }

  async ensureReady(): Promise<void> {
    await fs.mkdir(this.config.root, { recursive: true });
  }

  async write(filePath: string, body: Buffer | string | Readable, options?: WriteFileOptions): Promise<StoredFileInfo> {
    await this.ensureReady();
    const normalizedPath = filePath.replace(/^\/+/, '');
    const absolutePath = path.join(this.config.root, normalizedPath);
    await fs.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, await toBuffer(body));

    return {
      path: normalizedPath,
      reference: buildStorageReference(this.name, normalizedPath),
      visibility: options?.visibility ?? this.visibility,
      contentType: options?.contentType,
    };
  }

  async read(filePath: string): Promise<FileDownloadPayload> {
    const normalizedPath = filePath.replace(/^\/+/, '');
    const content = await fs.readFile(path.join(this.config.root, normalizedPath));
    return {
      content,
      contentType: 'application/octet-stream',
    };
  }

  async delete(filePath: string): Promise<void> {
    const normalizedPath = filePath.replace(/^\/+/, '');
    await fs.rm(path.join(this.config.root, normalizedPath), { force: true });
  }

  async exists(filePath: string): Promise<boolean> {
    const normalizedPath = filePath.replace(/^\/+/, '');
    try {
      await fs.access(path.join(this.config.root, normalizedPath));
      return true;
    } catch {
      return false;
    }
  }

  publicUrl(filePath: string): string {
    if (this.visibility !== 'public') {
      throw new Error(`Disk ${this.name} is private`);
    }

    const normalizedPath = filePath.replace(/^\/+/, '');
    if (this.config.baseUrl) {
      return `${this.config.baseUrl.replace(/\/+$/, '')}/${normalizedPath}`;
    }

    const mount = (this.config.publicMount ?? `/files/${this.name}`).replace(/\/+$/, '');
    return `${mount}/${normalizedPath}`;
  }

  getAbsolutePath(filePath: string): string {
    return path.join(this.config.root, filePath.replace(/^\/+/, ''));
  }

  getRoot(): string {
    return this.config.root;
  }

  getMountPath(): string {
    return (this.config.publicMount ?? `/files/${this.name}`).replace(/\/+$/, '');
  }
}

class S3StorageDisk implements StorageDisk {
  readonly name: string;
  readonly driver = 's3' as const;
  readonly visibility: DiskVisibility;
  private readonly client: MinioClient;

  constructor(private readonly config: S3DiskConfig) {
    this.name = config.name;
    this.visibility = config.visibility;
    this.client = new MinioClient({
      endPoint: config.endpoint === 'localhost' ? '127.0.0.1' : config.endpoint,
      port: config.port,
      useSSL: config.useSSL ?? false,
      accessKey: config.accessKey,
      secretKey: config.secretKey,
      region: config.region,
    });
  }

  private objectPath(filePath: string): string {
    const normalizedPath = filePath.replace(/^\/+/, '');
    const prefix = this.config.prefix?.replace(/^\/+|\/+$/g, '');
    return prefix ? `${prefix}/${normalizedPath}` : normalizedPath;
  }

  async ensureReady(): Promise<void> {
    if (this.config.autoCreateBucket === false) {
      return;
    }

    const exists = await this.client.bucketExists(this.config.bucket).catch(() => false);
    if (!exists) {
      await this.client.makeBucket(this.config.bucket, this.config.region ?? 'us-east-1');
    }

    if (this.visibility === 'public') {
      await this.client.setBucketPolicy(
        this.config.bucket,
        JSON.stringify({
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: '*',
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${this.config.bucket}/*`],
            },
          ],
        }),
      );
    }
  }

  async write(filePath: string, body: Buffer | string | Readable, options?: WriteFileOptions): Promise<StoredFileInfo> {
    await this.ensureReady();
    const normalizedPath = filePath.replace(/^\/+/, '');
    const buffer = await toBuffer(body);
    await this.client.putObject(
      this.config.bucket,
      this.objectPath(normalizedPath),
      buffer,
      buffer.length,
      options?.contentType ? { 'Content-Type': options.contentType } : undefined,
    );

    return {
      path: normalizedPath,
      reference: buildStorageReference(this.name, normalizedPath),
      visibility: options?.visibility ?? this.visibility,
      contentType: options?.contentType,
    };
  }

  async read(filePath: string): Promise<FileDownloadPayload> {
    const normalizedPath = filePath.replace(/^\/+/, '');
    const stream = await this.client.getObject(this.config.bucket, this.objectPath(normalizedPath));
    const content = await toBuffer(stream);
    const stat = await this.client.statObject(this.config.bucket, this.objectPath(normalizedPath));

    return {
      content,
      contentType: stat.metaData?.['content-type'] ?? 'application/octet-stream',
    };
  }

  async delete(filePath: string): Promise<void> {
    const normalizedPath = filePath.replace(/^\/+/, '');
    await this.client.removeObject(this.config.bucket, this.objectPath(normalizedPath));
  }

  async exists(filePath: string): Promise<boolean> {
    const normalizedPath = filePath.replace(/^\/+/, '');
    try {
      await this.client.statObject(this.config.bucket, this.objectPath(normalizedPath));
      return true;
    } catch {
      return false;
    }
  }

  publicUrl(filePath: string): string {
    if (this.visibility !== 'public') {
      throw new Error(`Disk ${this.name} is private`);
    }

    const normalizedPath = filePath.replace(/^\/+/, '');
    if (this.config.publicBaseUrl) {
      return `${this.config.publicBaseUrl.replace(/\/+$/, '')}/${normalizedPath}`;
    }

    const protocol = this.config.useSSL ? 'https' : 'http';
    const port = this.config.port ? `:${this.config.port}` : '';
    const prefix = this.config.prefix?.replace(/^\/+|\/+$/g, '');
    const pathSuffix = prefix ? `${prefix}/${normalizedPath}` : normalizedPath;
    return `${protocol}://${this.config.endpoint}${port}/${this.config.bucket}/${pathSuffix}`;
  }

  async temporaryUrl(filePath: string, expiresInSeconds = 300): Promise<string> {
    const normalizedPath = filePath.replace(/^\/+/, '');
    return this.client.presignedGetObject(
      this.config.bucket,
      this.objectPath(normalizedPath),
      expiresInSeconds,
    );
  }
}

export class StorageRegistry {
  private readonly disks = new Map<string, StorageDisk>();

  constructor(disks: StorageDisk[]) {
    for (const disk of disks) {
      this.disks.set(disk.name, disk);
    }
  }

  disk(name: string): StorageDisk {
    const disk = this.disks.get(name);
    if (!disk) {
      throw new Error(`Unknown disk: ${name}`);
    }
    return disk;
  }

  listDisks(): StorageDisk[] {
    return Array.from(this.disks.values());
  }

  listPublicLocalDisks(): Array<{ name: string; mountPath: string; root: string }> {
    return Array.from(this.disks.values())
      .filter((disk): disk is LocalStorageDisk => disk.driver === 'local' && typeof (disk as LocalStorageDisk).getRoot === 'function')
      .map((disk) => {
        if (disk.visibility !== 'public') {
          return null;
        }

        return {
          name: disk.name,
          mountPath: disk.getMountPath(),
          root: disk.getRoot(),
        };
      })
      .filter((item): item is { name: string; mountPath: string; root: string } => item !== null);
  }
}

export function createStorageRegistry(config: { disks: DiskConfig[] }): StorageRegistry {
  const disks = config.disks.map((diskConfig) => {
    if (diskConfig.driver === 'local') {
      return new LocalStorageDisk(diskConfig);
    }

    return new S3StorageDisk(diskConfig);
  });

  return new StorageRegistry(disks);
}
