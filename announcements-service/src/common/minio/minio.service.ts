import { Injectable, Logger } from '@nestjs/common';
import * as Minio from 'minio';
import { randomUUID } from 'crypto';

@Injectable()
export class MinioService {
  private client: Minio.Client;
  private readonly logger = new Logger(MinioService.name);
  private readonly bucketName = 'announcements';

  constructor() {
    const isProduction = process.env.NODE_ENV === 'production';

    this.client = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT!,
      ...(isProduction ? {} : { port: Number(process.env.MINIO_PORT) || 9000 }),
      useSSL: process.env.MINIO_USE_SSL === 'true',
      accessKey: process.env.MINIO_ACCESS_KEY!,
      secretKey: process.env.MINIO_SECRET_KEY!,
    });
  }

  async onModuleInit() {
    await this.ensureBucketExists();
  }

  async ensureBucketExists() {
    const bucketExists = await this.client
      .bucketExists(this.bucketName)
      .catch(() => false);

    if (!bucketExists) {
      await this.client.makeBucket(this.bucketName, 'us-east-1');
      this.logger.log(`✅ Bucket "${this.bucketName}" créé avec succès.`);
    } else {
      this.logger.log(`✅ Bucket "${this.bucketName}" déjà existant.`);
    }
  }

  async upload(
    file: Express.Multer.File,
    bucket = 'announcements',
  ): Promise<string> {
    const fileName = `${randomUUID()}-${file.originalname}`;

    const metaData = {
      'Content-Type': file.mimetype,
    };

    await this.client.putObject(
      bucket,
      fileName,
      file.buffer,
      file.size,
      metaData,
    );

    const endpoint =
      process.env.MINIO_PUBLIC_URL ||
      `http://${process.env.MINIO_ENDPOINT}:${process.env.MINIO_PORT}`;
    return `${endpoint}/${bucket}/${fileName}`;
  }
}
