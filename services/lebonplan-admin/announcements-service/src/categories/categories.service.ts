// src/categories/categories.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CreateCategoryDto } from './dtos/create-category.dto';
import { UpdateCategoryDto } from './dtos/update-category.dto';

@Injectable()
export class CategoriesService {
	constructor(private prisma: PrismaClient) { }

	async create(dto: CreateCategoryDto) {
		return this.prisma.category.create({ data: { ...dto } });
	}

	async getOne(id: string) {
		const category = await this.prisma.category.findUnique({ where: { id } });
		if (!category) throw new NotFoundException(`Category ${id} not found`);
		return category;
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
		return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
	}

	async getSubcategories(parentId: string) {
		return this.prisma.category.findMany({ where: { parentId } });
	}
}
