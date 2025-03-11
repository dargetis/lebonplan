// src/announcements/announcements.module.ts
import { Module } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { AnnouncementsService } from './announcements.service';
import { AnnouncementsController } from './announcements.controller';
import { KafkaService } from 'src/common/kafka/kafka.service';

@Module({
	controllers: [AnnouncementsController],
	providers: [
		AnnouncementsService,
		PrismaClient,
		KafkaService
	],
	exports: [AnnouncementsService],
})
export class AnnouncementsModule { }

