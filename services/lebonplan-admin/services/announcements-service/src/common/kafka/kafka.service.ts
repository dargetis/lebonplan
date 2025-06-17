import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { Kafka, Producer } from 'kafkajs';

@Injectable()
export class KafkaService implements OnModuleInit {
  private producer: Producer;

  async onModuleInit() {
    const kafka = new Kafka({
      clientId: 'announcements-service',
      brokers: [process.env.KAFKA_BROKER || '127.0.0.1:9092'],
    });
    this.producer = kafka.producer();
    await this.producer.connect();
  }

  async sendMessage(topic: string, message: any) {
    try {
      await this.producer.send({
        topic,
        messages: [{ value: JSON.stringify(message) }],
      });
      Logger.log(`Message sent to topic [${topic}]`);
    } catch (error) {
      Logger.error(`Error sending message to Kafka: ${error.message}`);
    }
  }
}
