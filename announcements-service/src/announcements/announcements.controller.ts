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
} from '@nestjs/common';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from './dtos/update-announcement.dto';
import { SearchAnnouncementDto } from './dtos/search-announcement.dto';

@Controller('announcements')
export class AnnouncementsController {
	constructor(private readonly announcementsService: AnnouncementsService) { }

	@Post()
	create(@Body() dto: CreateAnnouncementDto) {
		return this.announcementsService.create(dto);
	}

	@Get(':id')
	getOne(@Param('id') id: string) {
		return this.announcementsService.findOne(id);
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
	updatePrice(
		@Param('id') id: string,
		@Body('newPrice') newPrice: number,
	) {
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
