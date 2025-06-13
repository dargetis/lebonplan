import { Module } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PromotionsService } from './promotions.service';
import { PromotionsController } from './promotions.controller';
import { PromotionExpirationTask } from './promotion-expiration.task';

@Module({
  controllers: [PromotionsController],
  providers: [PromotionsService, PrismaClient, PromotionExpirationTask],
  exports: [PromotionsService],
})
export class PromotionsModule {}
