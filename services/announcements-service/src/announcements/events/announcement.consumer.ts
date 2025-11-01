import {
  Controller,
  Logger,
} from '@nestjs/common';
import { EventPattern, Payload, Ctx, KafkaContext } from '@nestjs/microservices';
import { ElasticsearchService } from '../../common/elasticsearch/elasticsearch.service';
import { KAFKA_EVENTS, KafkaMessage } from '@lebonplan/shared-kafka';

@Controller()
export class AnnouncementConsumer {
  private readonly logger = new Logger(AnnouncementConsumer.name);

  constructor(private readonly elasticsearchService: ElasticsearchService) { }

  @EventPattern(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_PUBLISHED)
  async handleAnnouncementPublished(
    @Payload() message: KafkaMessage,
    @Ctx() context: KafkaContext
  ): Promise<void> {
    try {
      this.logger.log(`Processing announcement published: ${message.payload.announceId}`);

      await this.elasticsearchService.indexAnnouncement({
        id: message.payload.announceId,
        sellerId: message.payload.sellerId,
        title: message.payload.title,
        price: message.payload.price,
        category: message.payload.category,
        description: message.payload.description,
        city: message.payload.city,
        district: message.payload.district,
        images: message.payload.images,
        publishedAt: message.payload.publishedAt
      });

      this.logger.log(`Indexed new announcement: ${message.payload.announceId}`);
    } catch (error) {
      this.logger.error('Error processing announcement published event:', error);
    }
  }

  @EventPattern(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_UPDATED)
  async handleAnnouncementUpdated(
    @Payload() message: KafkaMessage,
    @Ctx() context: KafkaContext
  ): Promise<void> {
    try {
      this.logger.log(`Processing announcement updated: ${message.payload.announceId}`);

      await this.elasticsearchService.indexAnnouncement({
        id: message.payload.announceId,
        sellerId: message.payload.sellerId,
        title: message.payload.title,
        price: message.payload.price,
        description: message.payload.description,
        images: message.payload.images,
        updatedAt: message.payload.updatedAt
      });

      this.logger.log(`Updated announcement: ${message.payload.announceId}`);
    } catch (error) {
      this.logger.error('Error processing announcement updated event:', error);
    }
  }

  @EventPattern(KAFKA_EVENTS['announcements-service'].ANNOUNCEMENT_DELETED)
  async handleAnnouncementDeleted(
    @Payload() message: KafkaMessage,
    @Ctx() context: KafkaContext
  ): Promise<void> {
    try {
      this.logger.log(`Processing announcement deleted: ${message.payload.announceId}`);

      await this.elasticsearchService.removeAnnouncement(message.payload.announceId);

      this.logger.log(`Deleted announcement: ${message.payload.announceId}`);
    } catch (error) {
      this.logger.error('Error processing announcement deleted event:', error);
    }
  }
}