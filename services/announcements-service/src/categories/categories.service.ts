// src/categories/categories.service.ts
import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Category, PrismaClient } from '@generated/prisma';
import { STORAGE, type StorageRegistry } from '@lebonplan/shared-storage';
import { CreateCategoryDto } from './dtos/create-category.dto';
import { UpdateCategoryDto } from './dtos/update-category.dto';
import { Types } from 'mongoose';
import { apiResponse } from '../common/responses/api-response.util';

export interface CategoryTree extends Category {
  children: CategoryTree[];
}

@Injectable()
export class CategoriesService {
  private readonly mediaDiskName = process.env.ANNOUNCEMENTS_MEDIA_DISK_NAME || 'media';

  constructor(
    private prisma: PrismaClient,
    @Inject(STORAGE)
    private readonly storage: StorageRegistry,
  ) { }

  private async uploadImage(file: Express.Multer.File): Promise<string> {
    const fileName = `${new Types.ObjectId().toHexString()}-${file.originalname}`;

    try {
      const disk = this.storage.disk(this.mediaDiskName);
      await disk.write(fileName, file.buffer, { contentType: file.mimetype });
      return disk.publicUrl(fileName);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new BadGatewayException(
        `Impossible d'uploader l'image (stockage indisponible). Vérifiez MINIO_* (${message})`,
      );
    }
  }

  async create(dto: CreateCategoryDto, file?: Express.Multer.File) {
    // Validation du parentId
    if (dto.parentId) {
      if (!Types.ObjectId.isValid(dto.parentId)) {
        throw new BadRequestException(
          'Invalid parentId. Must be a valid 24-hex ObjectID.',
        );
      }

      const parent = await this.prisma.category.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent category with id ${dto.parentId} does not exist.`,
        );
      }
    }

    let imageUrl: string | undefined = undefined;

    if (file) {
      imageUrl = await this.uploadImage(file);
    }

    const newCategory = await this.prisma.category.create({
      data: {
        name: dto.name,
        description: dto.description,
        parentId: dto.parentId || null,
        image: imageUrl,
      },
    });

    return apiResponse({
      data: newCategory,
      message: 'Catégorie créée avec succès',
    });
  }

  async getOne(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(
        'Invalid category id. Must be a valid 24-hex ObjectID.',
      );
    }
    const category = await this.prisma.category.findUnique({ where: { id } });

    if (!category) {
      throw new NotFoundException(`Category ${id} not found`);
    }
    const parents: Category[] = [];
    let currentParentId = category.parentId;

    while (currentParentId) {
      const parent = await this.prisma.category.findUnique({
        where: { id: currentParentId },
      });
      if (!parent) {
        break;
      }
      parents.push(parent);
      currentParentId = parent.parentId;
    }

    return {
      category,
      parents, // tableau d'objets Category
    };
  }

  async update(
    id: string,
    dto: UpdateCategoryDto,
    file?: Express.Multer.File,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(
        'Invalid category id. Must be a valid 24-hex ObjectID.',
      );
    }
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException(`Category ${id} not found`);

    const data: { name?: string; parentId?: string | null; image?: string } = {
      ...dto,
    };
    if (file) {
      data.image = await this.uploadImage(file);
    }
    return this.prisma.category.update({ where: { id }, data });
  }

  async remove(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(
        'Invalid category id. Must be a valid 24-hex ObjectID.',
      );
    }
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    await this.prisma.category.delete({ where: { id } });
    return true;
  }

  async list() {
    const categories = await this.prisma.category.findMany();
    const map = new Map<string, CategoryTree>();
    categories.forEach((cat) => {
      map.set(cat.id, {
        ...cat,
        children: [],
      });
    });
    const roots: CategoryTree[] = [];
    map.forEach((cat) => {
      if (!cat.parentId) {
        roots.push(cat);
      } else {
        const parent = map.get(cat.parentId);
        if (parent) {
          parent.children.push(cat);
        }
      }
    });
    return roots;
  }

  async getSubcategories(parentId: string) {
    return this.prisma.category.findMany({ where: { parentId } });
  }

  async listFlatCategories(keyword?: string, limit?: number) {
    return this.prisma.category.findMany({
      where: keyword
        ? {
          name: {
            contains: keyword,
            mode: 'insensitive',
          },
        }
        : undefined,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
      },
    });
  }
}
