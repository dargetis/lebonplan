// src/kafka/kafka.service.ts
import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { Kafka, Producer, Consumer, EachMessagePayload } from 'kafkajs';
import { UserUpdatedEvent } from '../contracts/user-updated.event';

@Injectable()
export class KafkaService implements OnModuleInit {
  private readonly logger = new Logger(KafkaService.name);
  private producer: Producer;
  private consumer: Consumer;

  private handlers: Map<
    string,
    (event: any, headers?: Record<string, any>) => Promise<void>
  > = new Map();

  async onModuleInit() {
    const kafka = new Kafka({
      clientId: 'announcement-service',
      brokers: [process.env.KAFKA_BROKER || '127.0.0.1:9092'],
    });

    this.producer = kafka.producer();
    await this.producer.connect();

    this.consumer = kafka.consumer({ groupId: 'announcement-service-group' });
    await this.consumer.connect();
    await this.consumer.subscribe({ topic: 'USER_EVENTS' });

    await this.consumer.run({
      eachMessage: async ({ message }: EachMessagePayload) => {
        const value = message.value?.toString();
        const headers = Object.fromEntries(
          Object.entries(message.headers || {}).map(([key, val]) => [
            key,
            val?.toString(),
          ]),
        );

        const type = headers.eventType?.toString();

        if (!type) {
          this.logger.warn('⚠️ Aucun eventType trouvé dans les headers Kafka.');
          return;
        }
        const handler = this.handlers.get(type);

        if (handler) {
          try {
            const raw = value ?? '{}';
            const payload = JSON.parse(raw) as unknown as UserUpdatedEvent;
            await handler(payload, headers);
          } catch (err) {
            this.logger.error(
              `❌ Erreur lors du traitement de l’événement ${type}:`,
              err,
            );
          }
        } else {
          this.logger.warn(
            `⚠️ Aucun handler enregistré pour le type d’événement : ${type}`,
          );
        }
      },
    });

    this.logger.log('✅ Kafka consumer initialisé');
  }

  async sendMessage(
    topic: string,
    message: any,
    headers?: Record<string, string>,
  ) {
    try {
      await this.producer.send({
        topic,
        messages: [
          {
            value: JSON.stringify(message),
            headers,
          },
        ],
      });
      this.logger.log(`📤 Message envoyé dans le topic [${topic}]`);
    } catch (error: unknown) {
      if (error instanceof Error) {
        this.logger.error(`❌ Échec d'envoi Kafka : ${error.message}`, error);
      } else {
        this.logger.error(`❌ Échec d'envoi Kafka inconnu :`, error);
      }
    }
  }

  registerHandler(
    eventType: string,
    handler: (payload: any, headers?: Record<string, any>) => Promise<void>,
  ) {
    this.handlers.set(eventType, handler);
    this.logger.log(`✅ Handler enregistré pour ${eventType}`);
  }
}
