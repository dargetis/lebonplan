import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles, UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AnnouncementsService } from '../services/announcements.service';
import { CreateAnnouncementDto } from '../dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from '../dtos/update-announcement.dto';
import { SearchAnnouncementDto } from '../dtos/search-announcement.dto';
import {
  ApiCreateAnnouncement,
  ApiSearchAnnouncements,
  ApiGetAnnouncement,
  ApiUpdateAnnouncement,
  ApiDeleteAnnouncement,
  ApiListAnnouncements,
  ApiAddImages,
  ApiUpdatePrice,
  ApiIncrementView,
  ApiIncrementInteraction,
} from '../decorators/announcements-swagger.decorators';
import { ApiBearerAuth } from '@nestjs/swagger';
import { DverifyAuthGuard } from '../../common/guards/dverify-auth.guard';



@UseGuards(DverifyAuthGuard)
@ApiBearerAuth('access-token')
@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly service: AnnouncementsService) {}

  // ─── Search by free‑text query ───────────────────────────
  @Get('search')
  @ApiSearchAnnouncements()
  async searchKeyword(
    @Query('q') query: string = 'test',
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.service.search(query, page, limit);
  }

  // ─── Create ───────────────────────────────────────────────
  @Post()
  @ApiCreateAnnouncement()
  @UseInterceptors(FilesInterceptor('images', 5))
  create(
    @Body() dto: CreateAnnouncementDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.service.create(dto, files);
  }

  // ─── Get one ──────────────────────────────────────────────
  @Get(':id')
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
  @ApiListAnnouncements()
  list(@Query() query: SearchAnnouncementDto) {
    return this.service.list(query);
  }

  // ─── Update price ─────────────────────────────────────────
  @Patch(':id/price')
  @ApiUpdatePrice()
  updatePrice(@Param('id') id: string, @Body('newPrice') newPrice: number) {
    return this.service.updatePrice(id, newPrice);
  }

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
}