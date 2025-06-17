import { Module, DynamicModule } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({})
export class KafkaClientModule {
  static register(serviceName: string, groupId: string): DynamicModule {
    return ClientsModule.register([
      {
        name: serviceName,
        transport: Transport.KAFKA,
        options: {
          client: {
            brokers: [process.env.KAFKA_BROKER || '127.0.0.1:9092'],
          },
          consumer: {
            groupId,
          },
        },
      },
    ]);
  }
}
