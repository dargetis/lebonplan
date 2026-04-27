import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { LoggingModule } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { DataVerifier } from 'dverify';

import {
    DverifyAuthGuard,
    RolesGuard
} from '@lebonplan/shared-auth';

import { AnnounceHttpService } from '../infrastructure/services/announce.http.service';
import { AnnounceService } from '../application/ports/announce.service';

// Token d'injection
export const ANNOUNCE_SERVICE = 'ANNOUNCE_SERVICE';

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
