import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { LoggingModule } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { StorageModule, type DiskConfig } from '@lebonplan/shared-storage';
import { DataVerifier } from 'dverify';
import path from 'node:path';

import {
    DverifyAuthGuard,
    RolesGuard
} from '@lebonplan/shared-auth';

import { AnnounceHttpService } from '../infrastructure/services/announce.http.service';

// Token d'injection
export const ANNOUNCE_SERVICE = 'ANNOUNCE_SERVICE';

function buildPrivateS3Disk(options: {
    name: string;
    bucketEnv: string;
    defaultBucket: string;
    prefixEnv: string;
    defaultPrefix: string;
    endpointEnv: string;
    portEnv: string;
    useSslEnv: string;
    accessKeyEnv: string;
    secretKeyEnv: string;
}): DiskConfig {
    return {
        name: options.name,
        driver: 's3',
        bucket: process.env[options.bucketEnv] || options.defaultBucket,
        prefix: process.env[options.prefixEnv] || options.defaultPrefix,
        visibility: 'private',
        endpoint: process.env[options.endpointEnv] || process.env.MINIO_ENDPOINT || '127.0.0.1',
        port: Number(process.env[options.portEnv] || process.env.MINIO_PORT || 9000),
        useSSL: (process.env[options.useSslEnv] || process.env.MINIO_USE_SSL || 'false') === 'true',
        accessKey: process.env[options.accessKeyEnv] || process.env.MINIO_ACCESS_KEY || 'minioadmin',
        secretKey: process.env[options.secretKeyEnv] || process.env.MINIO_SECRET_KEY || 'minioadmin123',
        autoCreateBucket: true,
    };
}

@Module({
    imports: [
        LoggingModule.forRoot({
            service: 'logistics-service',
            level: process.env.LOG_LEVEL as any || 'info',
            enableConsole: true,
            enableFile: process.env.NODE_ENV === 'production',
            filePath: process.env.LOG_FILE_PATH || './logs/logistics.log',
            rotation: { maxSize: '50m', maxFiles: '30d', compress: true }
        }),

        KafkaModule.forClients({
            config: {
                clientId: process.env.KAFKA_CLIENT_ID || 'logistics-service',
                brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
                groupId: process.env.KAFKA_GROUP_ID || 'logistics-group'
            },
            clients: [
                { name: 'KAFKA_DEFAULT_CLIENT', suffix: 'default' },
                { name: 'USERS_RPC_CLIENT', suffix: 'users-rpc' },
            ]
        }),

        StorageModule.forDisks({
            disks: [
                buildPrivateS3Disk({
                    name: process.env.LOGISTICS_KYC_DISK_NAME || 'kyc',
                    bucketEnv: 'LOGISTICS_KYC_S3_BUCKET',
                    defaultBucket: 'logistics-kyc',
                    prefixEnv: 'LOGISTICS_KYC_S3_PREFIX',
                    defaultPrefix: 'documents',
                    endpointEnv: 'LOGISTICS_KYC_S3_ENDPOINT',
                    portEnv: 'LOGISTICS_KYC_S3_PORT',
                    useSslEnv: 'LOGISTICS_KYC_S3_USE_SSL',
                    accessKeyEnv: 'LOGISTICS_KYC_S3_ACCESS_KEY',
                    secretKeyEnv: 'LOGISTICS_KYC_S3_SECRET_KEY',
                }),
                buildPrivateS3Disk({
                    name: process.env.LOGISTICS_QR_DISK_NAME || 'qr',
                    bucketEnv: 'LOGISTICS_QR_S3_BUCKET',
                    defaultBucket: 'logistics-qr',
                    prefixEnv: 'LOGISTICS_QR_S3_PREFIX',
                    defaultPrefix: 'qrcodes',
                    endpointEnv: 'LOGISTICS_QR_S3_ENDPOINT',
                    portEnv: 'LOGISTICS_QR_S3_PORT',
                    useSslEnv: 'LOGISTICS_QR_S3_USE_SSL',
                    accessKeyEnv: 'LOGISTICS_QR_S3_ACCESS_KEY',
                    secretKeyEnv: 'LOGISTICS_QR_S3_SECRET_KEY',
                }),
                {
                    name: process.env.LOGISTICS_CONTRACT_TEMPLATES_DISK_NAME || 'contracts',
                    driver: 'local',
                    root:
                        process.env.LOGISTICS_CONTRACT_TEMPLATES_ROOT ||
                        path.join(process.cwd(), 'services', 'logistics-service', 'assets', 'contracts'),
                    visibility: 'private',
                },
            ],
        })
    ],

    providers: [
        {
            provide: APP_GUARD,
            useClass: DverifyAuthGuard,
        },
        {
            provide: APP_GUARD,
            useClass: RolesGuard,
        },

        {
            provide: 'DATA_VERIFIER',
            useClass: DataVerifier,
        },

        // Service Announce
        {
            provide: ANNOUNCE_SERVICE,
            useClass: AnnounceHttpService,
        },
    ],

    exports: [
        LoggingModule,
        KafkaModule,
        'DATA_VERIFIER',
        ANNOUNCE_SERVICE
    ]
})
export class SharedModule { }
