import { Module } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { PromotionsService } from './promotions.service';
import { PromotionsController } from './promotions.controller';
import { PromotionExpirationTask } from './promotion-expiration.task';
import { PromotionActivationTask } from './promotion-activation.task';

@Module({
  controllers: [PromotionsController],
  providers: [
    PromotionsService,
    PrismaClient,
    PromotionExpirationTask,
    PromotionActivationTask,
  ],
  exports: [PromotionsService],
})
export class PromotionsModule { }
