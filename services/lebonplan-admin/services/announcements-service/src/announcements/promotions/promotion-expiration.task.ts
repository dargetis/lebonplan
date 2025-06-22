import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PromotionsService } from './promotions.service';

@Injectable()
export class PromotionExpirationTask {
  constructor(private readonly service: PromotionsService) {}

  @Cron('* * * * *')
  handleCron() {
    return this.service.expirePastPromotions();
  }
}
