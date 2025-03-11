// src/announcements/announcements.service.ts

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CreateAnnouncementDto } from './dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from './dtos/update-announcement.dto';
import { SearchAnnouncementDto } from './dtos/search-announcement.dto';
import { KafkaService } from '../common/kafka/kafka.service';

@Injectable()
export class AnnouncementsService {
	constructor(private prisma: PrismaClient, private kafkaService: KafkaService) { }

	async create(dto: CreateAnnouncementDto) {
		const newAnnouncement = await this.prisma.announcement.create({
			data: {
				...dto,
			},
		});
		// Publier un event dans Kafka
		await this.kafkaService.sendMessage('announcements', {
			event: 'AnnouncementCreated',
			payload: newAnnouncement,
		});
		return newAnnouncement;
	}

	async findOne(id: string) {
		const announcement = await this.prisma.announcement.findUnique({
			where: { id },
		});
		if (!announcement) {
			throw new NotFoundException(`Announcement with id ${id} not found`);
		}
		return announcement;
	}

	async update(id: string, dto: UpdateAnnouncementDto) {
		const announcement = await this.prisma.announcement.findUnique({ where: { id } });
		if (!announcement) {
			throw new NotFoundException(`Announcement with id ${id} not found`);
		}

		const updatedAnnouncement = await this.prisma.announcement.update({
			where: { id },
			data: { ...dto },
		});
		// Publier un event
		await this.kafkaService.sendMessage('announcements', {
			event: 'AnnouncementUpdated',
			payload: updatedAnnouncement,
		});
		return updatedAnnouncement;
	}

	async remove(id: string) {
		const announcement = await this.prisma.announcement.findUnique({ where: { id } });
		if (!announcement) {
			throw new NotFoundException(`Announcement with id ${id} not found`);
		}
		await this.prisma.announcement.delete({ where: { id } });
		// Publier un event
		await this.kafkaService.sendMessage('announcements', {
			event: 'AnnouncementDeleted',
			payload: { id },
		});
		return true;
	}

	/**
	 * Pagination + filtration
	 */
	async list(searchDto: SearchAnnouncementDto) {
		const {
			keyword,
			location,
			minPrice,
			maxPrice,
			categoryId,
			page = 1,
			limit = 10,
		} = searchDto;

		const skip = (page - 1) * limit;
		const take = limit;

		const whereClause: any = {};

		if (keyword) {
			// Cherche dans title ou description
			whereClause.OR = [
				{ title: { contains: keyword, mode: 'insensitive' } },
				{ description: { contains: keyword, mode: 'insensitive' } },
			];
		}

		if (location) {
			whereClause.location = { contains: location, mode: 'insensitive' };
		}

		if (minPrice !== undefined || maxPrice !== undefined) {
			whereClause.price = {};
			if (minPrice !== undefined) {
				whereClause.price.gte = Number(minPrice);
			}
			if (maxPrice !== undefined) {
				whereClause.price.lte = Number(maxPrice);
			}
		}

		if (categoryId) {
			whereClause.categoryId = categoryId;
		}

		const [results, total] = await Promise.all([
			this.prisma.announcement.findMany({
				where: whereClause,
				skip,
				take,
				orderBy: { createdAt: 'desc' },
			}),
			this.prisma.announcement.count({ where: whereClause }),
		]);

		return {
			results,
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		};
	}

	async updatePrice(announcementId: string, newPrice: number) {
		return this.prisma.announcement.update({
			where: { id: announcementId },
			data: { price: newPrice },
		});
	}

	async incrementViewCount(announcementId: string) {
		return this.prisma.announcement.update({
			where: { id: announcementId },
			data: { viewCount: { increment: 1 } },
		});
	}

	async incrementInteractionCount(announcementId: string) {
		return this.prisma.announcement.update({
			where: { id: announcementId },
			data: { interactionCount: { increment: 1 } },
		});
	}
}
