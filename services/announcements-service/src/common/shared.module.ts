import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { LoggingModule } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { StorageModule } from '@lebonplan/shared-storage';
import {
    AUTH_VERIFIER_TOKEN,
    AuthGuard,
    RolesGuard,
    createAuthVerifierProviders,
} from '@lebonplan/shared-auth';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env'
        }),

        LoggingModule.forRoot({
            service: 'announcements-service',
            level: process.env.LOG_LEVEL as any || 'info',
            enableConsole: true,
            enableFile: process.env.NODE_ENV === 'production',
            filePath: process.env.LOG_FILE_PATH || './logs/announcements.log',
            rotation: { maxSize: '50m', maxFiles: '30d', compress: true }
        }),

        KafkaModule.forClients({
            config: {
                clientId: process.env.KAFKA_CLIENT_ID || 'announcements-service',
                brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
                groupId: process.env.KAFKA_GROUP_ID || 'announcements-group'
            },
            clients: [{ name: 'KAFKA_DEFAULT_CLIENT', suffix: 'default' }]
        }),

        StorageModule.forDisks({
            disks: [
                {
                    name: process.env.ANNOUNCEMENTS_MEDIA_DISK_NAME || 'media',
                    driver: 's3',
                    bucket: process.env.MINIO_BUCKET_ANNOUNCEMENTS || 'announcements',
                    visibility: 'public',
                    endpoint: process.env.MINIO_ENDPOINT || '127.0.0.1',
                    port: Number(process.env.MINIO_PORT) || 9000,
                    useSSL: (process.env.MINIO_USE_SSL || 'false') === 'true',
                    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
                    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
                    publicBaseUrl: process.env.MINIO_PUBLIC_URL
                        ? `${process.env.MINIO_PUBLIC_URL.replace(/\/+$/, '')}/${process.env.MINIO_BUCKET_ANNOUNCEMENTS || 'announcements'}`
                        : `${(process.env.MINIO_USE_SSL || 'false') === 'true' ? 'https' : 'http'}://${process.env.MINIO_ENDPOINT || '127.0.0.1'}:${Number(process.env.MINIO_PORT) || 9000}/${process.env.MINIO_BUCKET_ANNOUNCEMENTS || 'announcements'}`,
                    autoCreateBucket: true,
                },
            ],
        })
    ],

    providers: [
        {
            provide: APP_GUARD,
            useClass: AuthGuard,
        },
        {
            provide: APP_GUARD,
            useClass: RolesGuard,
        },
        ...createAuthVerifierProviders({
            serviceName: 'announcements-service',
        }),
    ],

    exports: [
        LoggingModule,
        KafkaModule,
        AUTH_VERIFIER_TOKEN
    ]
})
export class SharedModule { }
