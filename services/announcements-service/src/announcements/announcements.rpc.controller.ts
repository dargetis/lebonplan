import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import { AnnouncementsService } from './announcements.service';
import { DecrementAnnouncementStockBatchDto } from './dtos/decrement-announcement-stock.dto';

@Controller()
export class AnnouncementsRpcController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @MessagePattern(KAFKA_RPC_PATTERNS['announcements-service'].DECREMENT_STOCK)
  async decrementStock(@Payload() payload: DecrementAnnouncementStockBatchDto) {
    return this.announcementsService.decrementStockBatch(payload.items);
  }
}
