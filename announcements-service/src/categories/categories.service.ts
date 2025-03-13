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
    // 1. Récupérer la catégorie initiale
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new NotFoundException(`Category ${id} not found`);
    }

    // 2. Remonter la chaîne de parentId
    const parents: Category[] = [];
    let currentParentId = category.parentId;

    // Tant qu'on a un parentId
    while (currentParentId) {
      const parent = await this.prisma.category.findUnique({
        where: { id: currentParentId },
      });
      if (!parent) {
        // Si jamais on ne trouve pas un parentId en base
        break;
      }
      parents.push(parent);
      currentParentId = parent.parentId; // on continue de remonter
    }

    // 3. Retourner l'objet avec la catégorie et la liste de ses parents
    return {
      category,
      parents, // tableau d'objets Category
    };
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    return this.prisma.category.update({ where: { id }, data: { ...dto } });
  }

  async remove(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    await this.prisma.category.delete({ where: { id } });
    return true;
  }

  async list() {
    // 1. Récupérer toutes les catégories
    const categories = await this.prisma.category.findMany();

    // 2. Transformer le tableau en un dictionnaire pour accès rapide
    //    key = category.id, value = un objet "mutable" où on pourra rajouter children
    const map = new Map<string, CategoryTree>();

    categories.forEach((cat) => {
      map.set(cat.id, {
        ...cat,
        children: [],
      });
    });

    // 3. Construire l'arbre : pour chaque catégorie, on l'ajoute dans
    //    la liste children de son parent si parentId != null
    const roots: CategoryTree[] = [];

    map.forEach((cat) => {
      if (!cat.parentId) {
        // Catégorie racine (pas de parent)
        roots.push(cat);
      } else {
        // Récupérer l'objet parent depuis le map, et y ajouter l'enfant
        const parent = map.get(cat.parentId);
        if (parent) {
          parent.children.push(cat);
        }
        // Si parent est introuvable, alors cat est "orphelin"
        // => vous pouvez décider de le pousser dans roots ou l'ignorer
      }
    });

    // 4. "roots" est maintenant la liste des catégories racines,
    //    chacune ayant un tableau "children" (récursif) plein
    return roots;
  }

  async getSubcategories(parentId: string) {
    return this.prisma.category.findMany({ where: { parentId } });
  }
}
