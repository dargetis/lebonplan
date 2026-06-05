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
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dtos/create-announcement.dto';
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
} from './decorators/announcements-swagger.decorators';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthPayload, Public } from '@lebonplan/shared-auth';
import { ExtendedAuthPayload } from './common/interfaces/extended-auth-payload.interface';
import { ImageFilesInterceptor } from '../common/utils/image.interceptor';
import { PromotionsService } from './promotions/promotions.service';
import { PromotionType } from '@generated/prisma';
import { UpdateAnnouncementDto } from './dtos/update-announcement.dto';
import { PreviewAnnouncementPricingDto } from './dtos/preview-announcement-pricing.dto';

@ApiTags('Announcements')
@ApiBearerAuth('access-token')
@Controller('announcements')
export class AnnouncementsController {
  constructor(
    private readonly service: AnnouncementsService,
    private readonly promotionsService: PromotionsService,
  ) {}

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

  @Post('pricing/preview')
  @Public()
  @ApiOperation({
    summary:
      'Preview the announcement pricing computed by the backend from the seller input and the resolved pricing revisions.',
  })
  @ApiBody({ type: PreviewAnnouncementPricingDto })
  @ApiResponse({ status: 200 })
  async previewPricing(@Body() dto: PreviewAnnouncementPricingDto) {
    return this.service.previewPricing(dto);
  }

  @Get('recommended')
  @Public()
  @ApiRecommendedAnnouncements()
  recommended(@Query('limit') limit = 10, @CurrentUser() user?: AuthPayload) {
    return this.service.recommended(Number(limit), user?.id);
  }

  @Get('promoted')
  @Public()
  @ApiPromotedAnnouncements()
  promoted(@Query('type') type: PromotionType) {
    return this.promotionsService.findActiveAnnouncements(type);
  }

  @Post()
  @ApiCreateAnnouncement()
  @UseInterceptors(ImageFilesInterceptor())
  create(
    @Body() dto: CreateAnnouncementDto,
    @CurrentUser() user: ExtendedAuthPayload,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.service.create(dto, user, files);
  }

  @Get('batch')
  @Public()
  @ApiGetBatchAnnouncements()
  findManyByIds(@Query() dto: GetBatchAnnouncementsDto, @CurrentUser() user?: AuthPayload) {
    return this.service.findManyByIds(dto.ids, user?.id);
  }

  @Get(':id')
  @Public()
  @ApiGetAnnouncement()
  findOne(@Param('id') id: string, @CurrentUser() user?: AuthPayload) {
    return this.service.findOne(id, user?.id);
  }

  @Patch('images/:id')
  @ApiAddImages()
  @UseInterceptors(FilesInterceptor('images', 5))
  addImages(
    @Param('id') id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.service.addImages(id, files);
  }

  @Patch(':id')
  @ApiUpdateAnnouncement()
  update(@Param('id') id: string, @Body() dto: UpdateAnnouncementDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @ApiDeleteAnnouncement()
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Get()
  @Public()
  @ApiListAnnouncements()
  list(
    @Query() query: SearchAnnouncementDto,
    @CurrentUser() user?: AuthPayload,
  ) {
    return this.service.list(query, user?.id);
  }

  @Patch(':id/view')
  @Public()
  @ApiIncrementView()
  incrementView(@Param('id') id: string) {
    return this.service.incrementViewCount(id);
  }

  @Patch(':id/interaction')
  @Public()
  @ApiIncrementInteraction()
  incrementInteraction(@Param('id') id: string) {
    return this.service.incrementInteractionCount(id);
  }

  @Post(':announcementId/favorite')
  @ApiToggleFavorite()
  toggleFavorite(
    @Param('announcementId') announcementId: string,
    @CurrentUser() user: { id: number },
  ) {
    return this.service.toggleFavorite(user.id, announcementId);
  }
}
