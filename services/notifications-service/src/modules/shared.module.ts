import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { KafkaModule } from '@lebonplan/shared-kafka';
import { DataVerifier } from 'dverify';

import {
    DverifyAuthGuard,
    RolesGuard
} from '@lebonplan/shared-auth';

@Module({
    imports: [
        KafkaModule.forClients({
            config: {
                clientId: process.env.KAFKA_CLIENT_ID || 'notifications-service',
                brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
                groupId: process.env.KAFKA_GROUP_ID || 'notifications-group'
            },
            clients: [
                { name: 'KAFKA_DEFAULT_CLIENT', suffix: 'default' },
                { name: 'USERS_RPC_CLIENT', suffix: 'users-rpc' }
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
    ],

    exports: [
        KafkaModule,
        'DATA_VERIFIER'
    ]
})
export class SharedModule { }
