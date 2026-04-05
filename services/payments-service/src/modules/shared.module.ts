import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { LoggingModule } from '@lebonplan/shared-logging';
import { KafkaModule } from '@lebonplan/shared-kafka';
import { DataVerifier } from 'dverify';

import {
    DverifyAuthGuard,
    RolesGuard
} from '@lebonplan/shared-auth';

@Module({
    imports: [
        LoggingModule.forRoot({
            service: 'payments-service',
            level: process.env.LOG_LEVEL as any || 'info',
            enableConsole: true,
            enableFile: process.env.NODE_ENV === 'production',
            filePath: process.env.LOG_FILE_PATH || './logs/payments.log',
            rotation: { maxSize: '50m', maxFiles: '30d', compress: true }
        }),

        KafkaModule.forClients({
            config: {
                clientId: process.env.KAFKA_CLIENT_ID || 'payments-service',
                brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
                groupId: process.env.KAFKA_GROUP_ID || 'payments-group'
            },
            clients: [{ name: 'KAFKA_DEFAULT_CLIENT', suffix: 'default' }]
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
    ],

    exports: [
        LoggingModule,
        KafkaModule,
        'DATA_VERIFIER'
    ]
})
export class SharedModule { }
