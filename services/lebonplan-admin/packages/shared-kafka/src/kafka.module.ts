import { Module, DynamicModule, Global } from '@nestjs/common';
import { KafkaProducerService } from './kafka-producer.service';
import { KafkaConsumerService } from './kafka-consumer.service';
import { KafkaConfig } from './types';
import { LoggingModule, LoggerService } from '@lebonplan/shared-logging';

@Global()
@Module({})
export class KafkaModule {
    static forRoot(config: KafkaConfig): DynamicModule {
        const producerProvider = {
            provide: KafkaProducerService,
            useFactory: (logger: LoggerService) => new KafkaProducerService(config, logger),
            inject: [LoggerService]
        };

        const consumerProvider = {
            provide: KafkaConsumerService,
            useFactory: (logger: LoggerService) => new KafkaConsumerService(config, logger),
            inject: [LoggerService]
        };

        return {
            module: KafkaModule,
            imports: [LoggingModule.forRoot()],
            providers: [
                producerProvider,
                consumerProvider
            ],
            exports: [KafkaProducerService, KafkaConsumerService],
        };
    }

    static forProducer(config: KafkaConfig): DynamicModule {
        const producerProvider = {
            provide: KafkaProducerService,
            useFactory: (logger: LoggerService) => new KafkaProducerService(config, logger),
            inject: [LoggerService]
        };

        return {
            module: KafkaModule,
            imports: [LoggingModule.forRoot()],
            providers: [producerProvider],
            exports: [KafkaProducerService],
        };
    }

    static forConsumer(config: KafkaConfig): DynamicModule {
        const consumerProvider = {
            provide: KafkaConsumerService,
            useFactory: (logger: LoggerService) => new KafkaConsumerService(config, logger),
            inject: [LoggerService]
        };

        return {
            module: KafkaModule,
            imports: [LoggingModule.forRoot()],
            providers: [consumerProvider],
            exports: [KafkaConsumerService],
        };
    }
}