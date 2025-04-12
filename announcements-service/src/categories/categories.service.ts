// src/categories/categories.service.ts
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Category, PrismaClient } from '@prisma/client';
import { CreateCategoryDto } from './dtos/create-category.dto';
import { UpdateCategoryDto } from './dtos/update-category.dto';
import { Types } from 'mongoose';

export interface CategoryTree extends Category {
  children: CategoryTree[];
}

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaClient) {}

  async create(dto: CreateCategoryDto) {
    // Vérifier si un parentId est fourni
    if (dto.parentId) {
      // 1) Vérifier que l'ID est un ObjectID valide
      if (!Types.ObjectId.isValid(dto.parentId)) {
        throw new BadRequestException(
          'Invalid parentId. Must be a valid 24-hex ObjectID.',
        );
      }

      // 2) Vérifier que la catégorie parent existe en base
      const parent = await this.prisma.category.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent category with id ${dto.parentId} does not exist.`,
        );
      }
    }

    // Si tout est OK, on crée la catégorie
    return this.prisma.category.create({
      data: {
        name: dto.name,
        parentId: dto.parentId || null,
      },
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

  async update(id: string, dto: UpdateCategoryDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(
        'Invalid category id. Must be a valid 24-hex ObjectID.',
      );
    }
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    return this.prisma.category.update({ where: { id }, data: { ...dto } });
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
}
