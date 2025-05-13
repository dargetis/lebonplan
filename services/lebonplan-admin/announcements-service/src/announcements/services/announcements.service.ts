// src/announcements/announcements.service.ts

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CreateAnnouncementDto } from '../dtos/create-announcement.dto';
import { UpdateAnnouncementDto } from '../dtos/update-announcement.dto';
import { SearchAnnouncementDto } from '../dtos/search-announcement.dto';
import { KafkaService } from '../../common/kafka/kafka.service';
import { Types } from 'mongoose';
import { ElasticsearchService } from '../../common/elasticsearch/elasticsearch.service';
import { MinioService } from '../../common/minio/minio.service';
import { Prisma } from '@prisma/client';

type AnnouncementWhereClause = Prisma.AnnouncementWhereInput;

@Injectable()
export class AnnouncementsService {
  constructor(
    private prisma: PrismaClient,
    private kafkaService: KafkaService,
    private elasticsearchService: ElasticsearchService,
    private minioService: MinioService,
  ) {}

  async create(dto: CreateAnnouncementDto, files?: Express.Multer.File[]) {
    if (!Types.ObjectId.isValid(dto.categoryId)) {
      throw new BadRequestException('Invalid categoryId format.');
    }

    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException(
        `Category with ID ${dto.categoryId} does not exist.`,
      );
    }

    const images: string[] = [];

    if (files && files.length > 0) {
      for (const file of files) {
        const imageUrl = await this.minioService.upload(file);
        images.push(imageUrl);
      }
    }

    const newAnnouncement = await this.prisma.announcement.create({
      data: {
        ...dto,
        images,
      },
    });

    await this.kafkaService.sendMessage('announcements', {
      event: 'AnnouncementCreated',
      payload: { ...newAnnouncement, category },
    });

    return newAnnouncement;
  }

  // Add images on existing announcement
  async addImages(id: string, files: Express.Multer.File[]) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid announcement ID format.');
    }

    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });

    if (!announcement) {
      throw new NotFoundException(`Announcement with ID ${id} not found.`);
    }

    const newImages: string[] = [];

    for (const file of files) {
      const imageUrl = await this.minioService.upload(file);
      newImages.push(imageUrl);
    }

    const updatedAnnouncement = await this.prisma.announcement.update({
      where: { id },
      data: { images: { push: newImages } },
      include: { category: true },
    });

    await this.kafkaService.sendMessage('announcements', {
      event: 'AnnouncementUpdated',
      payload: updatedAnnouncement,
    });

    return updatedAnnouncement;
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
    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });
    if (!announcement) {
      throw new NotFoundException(`Announcement with id ${id} not found`);
    }

    const updatedAnnouncement = await this.prisma.announcement.update({
      where: { id },
      data: { ...dto },
    });
    // Publish an event
    await this.kafkaService.sendMessage('announcements', {
      event: 'AnnouncementUpdated',
      payload: updatedAnnouncement,
    });
    return updatedAnnouncement;
  }

  async remove(id: string) {
    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });
    if (!announcement) {
      throw new NotFoundException(`Announcement with id ${id} not found`);
    }
    await this.prisma.announcement.delete({ where: { id } });
    // Publish an event
    await this.kafkaService.sendMessage('announcements', {
      event: 'AnnouncementDeleted',
      payload: { id },
    });
    return true;
  }

  async search(query: string, page: number, limit: number) {
    return this.elasticsearchService.searchAnnouncements(query, page, limit);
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

    const whereClause: AnnouncementWhereClause = {};

    if (keyword) {
      // Search inside title or description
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
    console.log('test');
    const [results, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where: whereClause,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { category: true },
      }),
      this.prisma.announcement.count({ where: whereClause }),

    ]);

    console.log(results);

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
