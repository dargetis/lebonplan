import { Module, DynamicModule, Global } from '@nestjs/common';
import { ClientsModule, ClientProviderOptions, MicroserviceOptions, Transport } from '@nestjs/microservices';
import { LoggingModule } from '@lebonplan/shared-logging';
import { KafkaClientRegistration, KafkaClientsModuleOptions, KafkaConfig } from './types';
import { KafkaProducerService } from './kafka-producer.service';

@Global()
@Module({})
export class KafkaModule {
    static forClients(options: KafkaClientsModuleOptions): DynamicModule {
        const providers = options.clients.map((client) =>
            this.createClientProviderOptions(client, options.config),
        );
        const hasDefaultClient = options.clients.some((client) => client.name === 'KAFKA_DEFAULT_CLIENT');

        return {
            module: KafkaModule,
            imports: [
                LoggingModule.forRoot(),
                ClientsModule.register(providers)
            ],
            providers: hasDefaultClient ? [KafkaProducerService] : [],
            exports: hasDefaultClient ? [ClientsModule, KafkaProducerService] : [ClientsModule]
        };
    }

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

    private static createClientProviderOptions(
        client: KafkaClientRegistration,
        config: KafkaConfig,
    ): ClientProviderOptions {
        return {
            name: client.name,
            transport: Transport.KAFKA,
            options: {
                client: {
                    clientId: `${config.clientId}-${client.suffix}`,
                    brokers: config.brokers,
                    retry: config.retry || {
                        retries: 5,
                        initialRetryTime: 100,
                        maxRetryTime: 30000,
                    },
                    connectionTimeout: 3000,
                    authenticationTimeout: 1000,
                    reauthenticationThreshold: 10000,
                    requestTimeout: 25000,
                },
                consumer: {
                    groupId: `${config.groupId}-${client.suffix}`,
                    sessionTimeout: 25000,
                    rebalanceTimeout: 60000,
                    heartbeatInterval: 3000,
                },
                producer: {
                    maxInFlightRequests: 1,
                    idempotent: false,
                    transactionTimeout: 30000,
                },
            },
        };
    }
}
