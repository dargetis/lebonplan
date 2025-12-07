import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from './dtos/update-announcement.dto';
import { SearchAnnouncementDto } from './dtos/search-announcement.dto';
import { GetBatchAnnouncementsDto } from './dtos/get-batch-announcements.dto';
import {
  ApiCreateAnnouncement,
  ApiSearchAnnouncements,
  ApiGetAnnouncement,
  ApiGetBatchAnnouncements,
  ApiUpdateAnnouncement,
  ApiDeleteAnnouncement,
  ApiListAnnouncements,
  ApiAddImages,
  ApiIncrementView,
  ApiIncrementInteraction,
  ApiToggleFavorite,
  ApiRecommendedAnnouncements,
  ApiPromotedAnnouncements,
  ApiCalculateCommission,
  ApiCalculatePriceDisplay,
} from './decorators/announcements-swagger.decorators';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DverifyAuthGuard } from '../common/guards/dverify-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { Public } from '../common/decorators/public.decorator';
import { AuthPayload } from '../common/interfaces/auth-payload.interface';
import { ImageFilesInterceptor } from '../common/utils/image.interceptor';
import { PromotionsService } from './promotions/promotions.service';
import { PromotionType } from '@generated/prisma';
import { CommissionService } from './commission.service';
import { CalculateCommissionDto } from './dtos/calculate-commission.dto';

@UseGuards(DverifyAuthGuard)
@ApiBearerAuth('access-token')
@Controller('announcements')
export class AnnouncementsController {
  constructor(
    private readonly service: AnnouncementsService,
    private readonly promotionsService: PromotionsService,
    private readonly commissionService: CommissionService,
  ) { }

  // ─── Search by free‑text query ───────────────────────────
  @Get('search')
  @Public()
  @ApiSearchAnnouncements()
  async searchKeyword(
    @Query('q') query: string = 'test',
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.service.search(query, page, limit);
  }

  // ─── Calculate commission ─────────────────────────────────
  @Get('commission/calculate')
  @Public()
  @ApiCalculateCommission()
  calculateCommission(@Query() dto: CalculateCommissionDto) {
    return this.commissionService.getCommissionDetails(dto.amount, dto.categoryId);
  }

  // ─── Calculate price display ──────────────────────────────
  @Get('price-display/calculate')
  @Public()
  @ApiCalculatePriceDisplay()
  calculatePriceDisplay(
    @Query('price') price: number,
    @Query('discount') discount: number = 0,
    @Query('priceDisplayMode') priceDisplayMode: string = 'without_commission',
    @Query('categoryId') categoryId?: string,
  ) {
    return this.service.calculatePriceDisplay(price, discount, priceDisplayMode, categoryId);
  }

  // ─── Recommended announcements ─────────────────────────────
  @Get('recommended')
  @Public()
  @ApiRecommendedAnnouncements()
  recommended(@Query('limit') limit = 10, @CurrentUser() user?: JwtPayload) {
    return this.service.recommended(Number(limit), user?.id);
  }

  // ─── Announcements with active promotions ─────────────────
  @Get('promoted')
  @Public()
  @ApiPromotedAnnouncements()
  promoted(@Query('type') type: PromotionType) {
    return this.promotionsService.findActiveAnnouncements(type);
  }

  // ─── Create ───────────────────────────────────────────────
  @Post()
  @ApiCreateAnnouncement()
  @UseInterceptors(ImageFilesInterceptor())
  create(
    @Body() dto: CreateAnnouncementDto,
    @CurrentUser() user: AuthPayload,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.service.create(dto, user, files);
  }

  // ─── Get batch by IDs ────────────────────────────────────
  @Get('batch')
  @Public()
  @ApiGetBatchAnnouncements()
  findManyByIds(@Query() dto: GetBatchAnnouncementsDto) {
    return this.service.findManyByIds(dto.ids);
  }

  // ─── Get one ──────────────────────────────────────────────
  @Get(':id')
  @Public()
  @ApiGetAnnouncement()
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  // ─── Add Images ───────────────────────────────────────────
  @Patch('images/:id')
  @ApiAddImages()
  @UseInterceptors(FilesInterceptor('images', 5))
  addImages(
    @Param('id') id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.service.addImages(id, files);
  }

  // ─── Update ───────────────────────────────────────────────
  @Patch(':id')
  @ApiUpdateAnnouncement()
  update(@Param('id') id: string, @Body() dto: UpdateAnnouncementDto) {
    return this.service.update(id, dto);
  }

  // ─── Delete ───────────────────────────────────────────────
  @Delete(':id')
  @ApiDeleteAnnouncement()
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  // ─── List with advanced filters ───────────────────────────
  @Get()
  @Public()
  @ApiListAnnouncements()
  list(
    @Query() query: SearchAnnouncementDto,
    @CurrentUser() user?: JwtPayload,
  ) {
    return this.service.list(query, user?.id);
  }

  // ─── Update price ─────────────────────────────────────────
  // @Patch(':id/price')
  // @ApiUpdatePrice()
  // updatePrice(@Param('id') id: string, @Body('newPrice') newPrice: number) {
  //   return this.service.updatePrice(id, newPrice);
  // }

  // ─── Increment view count ─────────────────────────────────
  @Patch(':id/view')
  @ApiIncrementView()
  incrementView(@Param('id') id: string) {
    return this.service.incrementViewCount(id);
  }

  // ─── Increment interaction count ──────────────────────────
  @Patch(':id/interaction')
  @ApiIncrementInteraction()
  incrementInteraction(@Param('id') id: string) {
    return this.service.incrementInteractionCount(id);
  }

  // ─── Toggle favorite ──────────────────────────
  @Post(':announcementId/favorite')
  @ApiToggleFavorite()
  toggleFavorite(
    @Param('announcementId') announcementId: string,
    @CurrentUser() user: { id: number },
  ) {
    return this.service.toggleFavorite(user.id, announcementId);
  }
}
