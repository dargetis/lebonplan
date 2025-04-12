// src/announcements/announcements.controller.ts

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
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from './dtos/update-announcement.dto';
import { SearchAnnouncementDto } from './dtos/search-announcement.dto';
import { FilesInterceptor } from '@nestjs/platform-express';

@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Get('search')
  async searchAnnouncements(
    @Query('q') query: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.announcementsService.search(query, page, limit);
  }

  @Post()
  @UseInterceptors(FilesInterceptor('images', 5))
  create(
    @Body() dto: CreateAnnouncementDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.announcementsService.create(dto, files);
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.announcementsService.findOne(id);
  }

  @Patch('images/:id')
  @UseInterceptors(FilesInterceptor('images', 5))
  async addImages(
    @Param('id') id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.announcementsService.addImages(id, files);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAnnouncementDto) {
    return this.announcementsService.update(id, dto);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.announcementsService.remove(id);
  }

  @Get()
  search(@Query() query: SearchAnnouncementDto) {
    return this.announcementsService.list(query);
  }

  @Patch(':id/price')
  updatePrice(@Param('id') id: string, @Body('newPrice') newPrice: number) {
    return this.announcementsService.updatePrice(id, newPrice);
  }

  @Patch(':id/view')
  incrementView(@Param('id') id: string) {
    return this.announcementsService.incrementViewCount(id);
  }

  @Patch(':id/interaction')
  incrementInteraction(@Param('id') id: string) {
    return this.announcementsService.incrementInteractionCount(id);
  }
}
