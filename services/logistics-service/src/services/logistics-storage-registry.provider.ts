import path from 'node:path';
import { createStorageRegistry, type DiskConfig } from '@lebonplan/shared-storage';

export const LOGISTICS_STORAGE_REGISTRY = 'LOGISTICS_STORAGE_REGISTRY';

function buildKycDiskConfig(): DiskConfig {
  const diskName = process.env.LOGISTICS_KYC_DISK_NAME || 'logistics-kyc-private';
  const driver = (process.env.LOGISTICS_KYC_DISK_DRIVER || 'local') as 'local' | 's3';

  if (driver === 's3') {
    return {
      name: diskName,
      driver: 's3',
      bucket: process.env.LOGISTICS_KYC_S3_BUCKET || 'logistics-kyc',
      prefix: process.env.LOGISTICS_KYC_S3_PREFIX || 'documents',
      visibility: 'private',
      endpoint: process.env.LOGISTICS_KYC_S3_ENDPOINT || process.env.MINIO_ENDPOINT || '127.0.0.1',
      port: Number(process.env.LOGISTICS_KYC_S3_PORT || process.env.MINIO_PORT || 9000),
      useSSL: (process.env.LOGISTICS_KYC_S3_USE_SSL || process.env.MINIO_USE_SSL || 'false') === 'true',
      accessKey: process.env.LOGISTICS_KYC_S3_ACCESS_KEY || process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretKey: process.env.LOGISTICS_KYC_S3_SECRET_KEY || process.env.MINIO_SECRET_KEY || 'minioadmin123',
      autoCreateBucket: true,
    };
  }

  return {
    name: diskName,
    driver: 'local',
    root: process.env.LOGISTICS_KYC_LOCAL_ROOT || path.join(process.cwd(), 'uploads', 'kyc'),
    visibility: 'private',
  };
}

function buildQrDiskConfig(): DiskConfig {
  const diskName = process.env.LOGISTICS_QR_DISK_NAME || 'logistics-qr';
  const driver = (process.env.LOGISTICS_QR_DISK_DRIVER || 'local') as 'local' | 's3';

  if (driver === 's3') {
    return {
      name: diskName,
      driver: 's3',
      bucket: process.env.LOGISTICS_QR_S3_BUCKET || 'logistics-qr',
      prefix: process.env.LOGISTICS_QR_S3_PREFIX || 'qrcodes',
      visibility: 'private',
      endpoint: process.env.LOGISTICS_QR_S3_ENDPOINT || process.env.MINIO_ENDPOINT || '127.0.0.1',
      port: Number(process.env.LOGISTICS_QR_S3_PORT || process.env.MINIO_PORT || 9000),
      useSSL: (process.env.LOGISTICS_QR_S3_USE_SSL || process.env.MINIO_USE_SSL || 'false') === 'true',
      accessKey: process.env.LOGISTICS_QR_S3_ACCESS_KEY || process.env.MINIO_ACCESS_KEY || 'minioadmin',
      secretKey: process.env.LOGISTICS_QR_S3_SECRET_KEY || process.env.MINIO_SECRET_KEY || 'minioadmin123',
      autoCreateBucket: true,
    };
  }

  return {
    name: diskName,
    driver: 'local',
    root: process.env.LOGISTICS_QR_LOCAL_ROOT || path.join(process.cwd(), 'uploads', 'qrcodes'),
    visibility: 'private',
  };
}

function buildContractDiskConfig(): DiskConfig {
  const diskName = process.env.LOGISTICS_CONTRACT_TEMPLATES_DISK_NAME || 'logistics-contract-templates-private';

  return {
    name: diskName,
    driver: 'local',
    root:
      process.env.LOGISTICS_CONTRACT_TEMPLATES_ROOT ||
      path.join(process.cwd(), 'services', 'logistics-service', 'assets', 'contracts'),
    visibility: 'private',
  };
}

export const logisticsStorageRegistryProvider = {
  provide: LOGISTICS_STORAGE_REGISTRY,
  useFactory: () =>
    createStorageRegistry({
      disks: [buildKycDiskConfig(), buildQrDiskConfig(), buildContractDiskConfig()],
    }),
};
