import { Controller, Post, Param, Body, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthPayload, CurrentUser, Public } from '@lebonplan/shared-auth';
import { ReviewsService } from './reviews.service';
import { RateSellerDto } from './dto/rate-seller.dto';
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

  @Post(':sellerId')
  @ApiRateSeller()
  async rateSeller(
    @Param('sellerId') sellerId: number,
    @CurrentUser() user: AuthPayload,
    @Body() dto: RateSellerDto,
  ) {
    return this.reviewsService.rateSeller(sellerId, user.id, dto);
  }

  @Public()
  @Get('seller/:sellerId')
  @ApiGetReviewsForSeller()
  async getReviewsForSeller(@Param('sellerId') sellerId: number) {
    return this.reviewsService.getReviewsForSeller(sellerId);
  }

  @Get('me')
  @ApiGetMyReviews()
  async getMyReviews(@CurrentUser() user: AuthPayload) {
    return this.reviewsService.getReviewsByUser(user.id);
  }
}
