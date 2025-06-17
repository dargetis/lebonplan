// src/attributes/attributes.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma';
import { CreateAttributeDto } from './dtos/create-attribute.dto';
import { UpdateAttributeDto } from './dtos/update-attribute.dto';

@Injectable()
export class AttributesService {
  constructor(private prisma: PrismaClient) { }

  async create(dto: CreateAttributeDto) {
    return this.prisma.attribute.create({ data: { ...dto } });
  }

  async getAllByAnnouncement(announcementId: string) {
    return this.prisma.attribute.findMany({ where: { announcementId } });
  }

  async update(id: string, dto: UpdateAttributeDto) {
    const attribute = await this.prisma.attribute.findUnique({ where: { id } });
    if (!attribute) throw new NotFoundException(`Attribute ${id} not found`);
    return this.prisma.attribute.update({
      where: { id },
      data: { ...dto },
    });
  }

  async remove(id: string) {
    const attribute = await this.prisma.attribute.findUnique({ where: { id } });
    if (!attribute) throw new NotFoundException(`Attribute ${id} not found`);
    await this.prisma.attribute.delete({ where: { id } });
    return true;
  }
}
