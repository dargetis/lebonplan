import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { createStorageRegistry, type StorageRegistry } from '@lebonplan/shared-storage';

@Injectable()
export class MinioService {
  private readonly logger = new Logger(MinioService.name);
  private readonly bucketName = process.env.MINIO_BUCKET_ANNOUNCEMENTS || 'announcements';
  private readonly diskName = 'announcements-public';
  private readonly storage: StorageRegistry;

  constructor() {
    const endPoint = process.env.MINIO_ENDPOINT || '127.0.0.1';
    const port = Number(process.env.MINIO_PORT) || 9000;
    const useSSL = (process.env.MINIO_USE_SSL || 'false') === 'true';
    const publicBase = process.env.MINIO_PUBLIC_URL
      ? `${process.env.MINIO_PUBLIC_URL.replace(/\/+$/, '')}/${this.bucketName}`
      : `${useSSL ? 'https' : 'http'}://${endPoint}:${port}/${this.bucketName}`;

    this.storage = createStorageRegistry({
      disks: [
        {
          name: this.diskName,
          driver: 's3',
          bucket: this.bucketName,
          visibility: 'public',
          endpoint: endPoint,
          port,
          useSSL,
          accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
          secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
          publicBaseUrl: publicBase,
          autoCreateBucket: true,
        },
      ],
    });
  }

  async onModuleInit() {
    await this.ensureBucketExists();
  }

  async ensureBucketExists() {
    try {
      await this.storage.disk(this.diskName).ensureReady();
      this.logger.log(`✅ Bucket "${this.bucketName}" : lecture publique activée.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `Minio inaccessible au démarrage (${msg}). Le service démarre ; les uploads échoueront avec une erreur explicite. Utilisez MINIO_ENDPOINT=127.0.0.1 si localhost résout en IPv6.`,
      );
    }
  }

  async upload(
    file: Express.Multer.File,
    _bucket = 'announcements',
  ): Promise<string> {
    const fileName = `${randomUUID()}-${file.originalname}`;

    try {
      const disk = this.storage.disk(this.diskName);
      await disk.write(
        fileName,
        file.buffer,
        { contentType: file.mimetype }
      );

      return disk.publicUrl(fileName);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error('Minio upload failed', { fileName, message });
      throw new BadGatewayException(
        `Impossible d'uploader l'image (stockage indisponible). Vérifiez MINIO_* (${message})`,
      );
    }
  }
}
