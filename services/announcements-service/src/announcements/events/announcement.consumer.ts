import {
  Injectable,
  OnModuleInit,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import { ElasticsearchService } from '../../common/elasticsearch/elasticsearch.service';

interface AnnouncementEvent {
  event: string;
  payload: { id: string;[key: string]: any };
}

@Injectable()
export class AnnouncementConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AnnouncementConsumer.name);
  private consumer: Consumer;

  constructor(private readonly elasticsearchService: ElasticsearchService) { }

  async onModuleInit() {
    try {
      const kafka = new Kafka({
        brokers: [process.env.KAFKA_BROKER || '127.0.0.1:9092'],
      });

      this.consumer = kafka.consumer({
        groupId: 'announcement-consumer-group',
      });
      await this.consumer.connect();
      await this.consumer.subscribe({
        topic: 'announcements',
        fromBeginning: true,
      });

      await this.consumer.run({
        eachMessage: async ({ topic, message }: EachMessagePayload) => {
          try {
            if (!message.value) {
              this.logger.warn('Received empty message from Kafka');
              return;
            }

            this.logger.log(`Processing message from topic: ${topic}`);

            const event: AnnouncementEvent = JSON.parse(
              message.value.toString(),
            ) as AnnouncementEvent;

            switch (event.event) {
              case 'AnnouncementCreated':
                await this.elasticsearchService.indexAnnouncement(
                  event.payload,
                );
                this.logger.log(
                  `Indexed new announcement: ${event.payload.id}`,
                );
                break;

              case 'AnnouncementUpdated':
                await this.elasticsearchService.indexAnnouncement(
                  event.payload,
                );
                this.logger.log(`Updated announcement: ${event.payload.id}`);
                break;

              case 'AnnouncementDeleted':
                await this.elasticsearchService.removeAnnouncement(
                  event.payload.id,
                );
                this.logger.log(`Deleted announcement: ${event.payload.id}`);
                break;

              default:
                this.logger.warn(
                  `Unknown Kafka event received: ${event.event}`,
                );
                break;
            }
          } catch (error) {
            this.logger.error('Error processing Kafka message:', error);
          }
        },
      });
    } catch (error) {
      this.logger.error('Error initializing Kafka consumer:', error);
      process.exit(1);
    }
  }

  async onModuleDestroy() {
    try {
      await this.consumer.disconnect();
      this.logger.log('Kafka consumer disconnected.');
    } catch (error) {
      this.logger.error('Error disconnecting Kafka consumer:', error);
    }
  }
}