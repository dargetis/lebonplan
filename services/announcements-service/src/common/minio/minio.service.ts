import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import * as Minio from 'minio';
import { randomUUID } from 'crypto';

@Injectable()
export class MinioService {
  private client: Minio.Client;
  private readonly logger = new Logger(MinioService.name);
  private readonly bucketName = 'announcements';

  constructor() {
    const endPoint = process.env.MINIO_ENDPOINT || '127.0.0.1';
    this.client = new Minio.Client({
      endPoint: endPoint === 'localhost' ? '127.0.0.1' : endPoint,
      port: Number(process.env.MINIO_PORT) || 9000,
      useSSL: false,
      accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
    });
  }

  async onModuleInit() {
    await this.ensureBucketExists();
  }

  /** Politique S3 : lecture publique des objets (GET anonyme autorisé). */
  private getPublicReadPolicy(): string {
    return JSON.stringify({
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Principal: '*',
          Action: ['s3:GetObject'],
          Resource: [`arn:aws:s3:::${this.bucketName}/*`],
        },
      ],
    });
  }

  async ensureBucketExists() {
    try {
      const bucketExists = await this.client
        .bucketExists(this.bucketName)
        .catch(() => false);

      if (!bucketExists) {
        await this.client.makeBucket(this.bucketName, 'us-east-1');
        this.logger.log(`✅ Bucket "${this.bucketName}" créé avec succès.`);
      } else {
        this.logger.log(`✅ Bucket "${this.bucketName}" déjà existant.`);
      }

      await this.client.setBucketPolicy(
        this.bucketName,
        this.getPublicReadPolicy(),
      );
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
    bucket = 'announcements',
  ): Promise<string> {
    const fileName = `${randomUUID()}-${file.originalname}`;
    const metaData = { 'Content-Type': file.mimetype };

    try {
      await this.client.putObject(
        bucket,
        fileName,
        file.buffer,
        file.size,
        metaData,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error('Minio upload failed', { fileName, message });
      throw new BadGatewayException(
        `Impossible d'uploader l'image (stockage indisponible). Vérifiez MINIO_* (${message})`,
      );
    }

    const endpoint =
      process.env.MINIO_PUBLIC_URL ||
      `http://${process.env.MINIO_ENDPOINT}:${process.env.MINIO_PORT}`;
    return `${endpoint}/${bucket}/${fileName}`;
  }
}
