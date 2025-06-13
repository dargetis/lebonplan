import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PromotionsService } from './promotions.service';

@Injectable()
export class PromotionExpirationTask {
  constructor(private readonly service: PromotionsService) {}

  @Cron('0 * * * *')
  handleCron() {
    return this.service.expirePastPromotions();
  }
}
