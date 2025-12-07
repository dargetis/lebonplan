import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { KafkaModule } from '@lebonplan/shared-kafka';
import { DataVerifier } from 'dverify';

import {
    DverifyAuthGuard,
    RolesGuard
} from '@lebonplan/shared-auth';

@Module({
    imports: [
        KafkaModule.forProducer({
            clientId: process.env.KAFKA_CLIENT_ID || 'notifications-service',
            brokers: (process.env.KAFKA_BROKER || '127.0.0.1:9092').split(','),
            groupId: process.env.KAFKA_GROUP_ID || 'notifications-group'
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
