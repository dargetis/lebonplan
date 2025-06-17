import { Module, DynamicModule, Global } from '@nestjs/common';
import { ClientsModule, MicroserviceOptions, Transport } from '@nestjs/microservices';
import { LoggingModule } from '@lebonplan/shared-logging';
import { KafkaConfig } from './types';
import { KafkaProducerService } from './kafka-producer.service';

@Global()
@Module({})
export class KafkaModule {
    /**
     * Register as producer only (for API gateways and services that only emit events)
     */
    static forProducer(config: KafkaConfig): DynamicModule {
        return {
            module: KafkaModule,
            imports: [
                LoggingModule.forRoot(),
                ClientsModule.register([
                    {
                        name: 'KAFKA_PRODUCER',
                        transport: Transport.KAFKA,
                        options: {
                            client: {
                                clientId: config.clientId,
                                brokers: config.brokers,
                                retry: config.retry || {
                                    retries: 5,
                                    initialRetryTime: 100,
                                    maxRetryTime: 30000
                                },
                                connectionTimeout: 3000,
                                authenticationTimeout: 1000,
                                reauthenticationThreshold: 10000,
                                requestTimeout: 25000
                            },
                            producer: {
                                maxInFlightRequests: 1,
                                idempotent: false,
                                transactionTimeout: 30000
                            }
                        }
                    }
                ])
            ],
            providers: [KafkaProducerService],
            exports: [KafkaProducerService]
        };
    }

    /**
     * Register as both producer and consumer (for microservices)
     */
    static forRoot(config: KafkaConfig): DynamicModule {
        return {
            module: KafkaModule,
            imports: [
                LoggingModule.forRoot(),
                ClientsModule.register([
                    {
                        name: 'KAFKA_CLIENT',
                        transport: Transport.KAFKA,
                        options: {
                            client: {
                                clientId: config.clientId,
                                brokers: config.brokers,
                                retry: config.retry || {
                                    retries: 5,
                                    initialRetryTime: 100,
                                    maxRetryTime: 30000
                                }
                            },
                            consumer: {
                                groupId: config.groupId,
                                sessionTimeout: 25000,
                                rebalanceTimeout: 60000,
                                heartbeatInterval: 3000
                            },
                            producer: {
                                maxInFlightRequests: 1,
                                idempotent: false,
                                transactionTimeout: 30000
                            }
                        }
                    }
                ])
            ],
            providers: [KafkaProducerService],
            exports: [KafkaProducerService]
        };
    }

    /**
     * Helper method to get microservice options for main.ts
     */
    // 🚀 NOUVELLE MÉTHODE (consumer complet)
    static getMicroserviceOptions(config: KafkaConfig): MicroserviceOptions {
        return {
            transport: Transport.KAFKA,
            options: {
                client: {
                    clientId: config.clientId,
                    brokers: config.brokers,
                    retry: {
                        retries: 5,
                        initialRetryTime: 300,
                        maxRetryTime: 30000
                    }
                },
                consumer: {
                    groupId: config.groupId,
                    sessionTimeout: 30000,
                    rebalanceTimeout: 60000,
                    heartbeatInterval: 3000,
                    allowAutoTopicCreation: true
                },
                subscribe: {
                    fromBeginning: true
                }
            }
        };
    }
}