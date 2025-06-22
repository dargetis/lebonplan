import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import {
  ApiCreatePromotion,
  ApiActivatePromotion,
  ApiCancelPromotion,
  ApiListPromotions,
} from './swagger.decorators';
import { PromotionsService } from './promotions.service';
import { CreatePromotionDto } from './dtos/create-promotion.dto';
import { UpdatePromotionStatusDto } from './dtos/update-promotion-status.dto';

@Controller()
export class PromotionsController {
  constructor(private readonly service: PromotionsService) {}

  @Post('announcements/:id/promotions')
  @ApiCreatePromotion()
  create(@Param('id') id: string, @Body() dto: CreatePromotionDto) {
    return this.service.create(id, dto);
  }

  @Patch('promotions/:promotionId/activate')
  @ApiActivatePromotion()
  activate(
    @Param('promotionId') promotionId: string,
    @Body() _dto: UpdatePromotionStatusDto,
  ) {
    return this.service.activate(promotionId);
  }

  @Patch('promotions/:promotionId/cancel')
  @ApiCancelPromotion()
  cancel(
    @Param('promotionId') promotionId: string,
    @Body() _dto: UpdatePromotionStatusDto,
  ) {
    return this.service.cancel(promotionId);
  }

  @Get('announcements/:id/promotions')
  @ApiListPromotions()
  list(@Param('id') id: string) {
    return this.service.findByAnnouncement(id);
  }
}
