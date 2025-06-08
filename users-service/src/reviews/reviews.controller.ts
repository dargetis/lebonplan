import { Controller, Post, Param, Body, Get, UseGuards } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { RateSellerDto } from './dto/rate-seller.dto';
import { DverifyAuthGuard } from '../auth/guards/dverify-auth.guard';
import { AuthPayload } from '../auth/interfaces/auth-payload.interface';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import {
  ApiGetMyReviews,
  ApiGetReviewsForSeller,
  ApiRateSeller,
} from './decorators/reviews-swagger';

@ApiTags('Reviews')
@Controller('reviews')
@ApiBearerAuth('access-token')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @UseGuards(DverifyAuthGuard)
  @Post(':sellerId')
  @ApiRateSeller()
  async rateSeller(
    @Param('sellerId') sellerId: number,
    @CurrentUser() user: AuthPayload,
    @Body() dto: RateSellerDto,
  ) {
    return this.reviewsService.rateSeller(sellerId, user.id, dto);
  }

  @Get('seller/:sellerId')
  @ApiGetReviewsForSeller()
  async getReviewsForSeller(@Param('sellerId') sellerId: number) {
    return this.reviewsService.getReviewsForSeller(sellerId);
  }

  @UseGuards(DverifyAuthGuard)
  @Get('me')
  @ApiGetMyReviews()
  async getMyReviews(@CurrentUser() user: AuthPayload) {
    return this.reviewsService.getReviewsByUser(user.id);
  }
}
