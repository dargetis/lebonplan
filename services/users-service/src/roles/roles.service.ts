import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateRoleDto, UpdateRoleDto } from './dto/role.dto';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.role.findMany({
      include: {
        _count: {
          select: { users: true },
        },
      },
      orderBy: { roleName: 'asc' },
    });
  }

  async findById(id: number) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    return role;
  }

  async findByName(roleName: string) {
    return this.prisma.role.findUnique({
      where: { roleName },
    });
  }

  async create(createRoleDto: CreateRoleDto) {
    // Vérifier si le rôle existe déjà
    const existing = await this.findByName(createRoleDto.roleName);
    if (existing) {
      throw new ConflictException(`Role "${createRoleDto.roleName}" already exists`);
    }

    return this.prisma.role.create({
      data: createRoleDto,
    });
  }

  async update(id: number, updateRoleDto: UpdateRoleDto) {      
    await this.findById(id);

    if (updateRoleDto.roleName) {
      const usersCount = await this.prisma.user.count({
        where: { roles: { some: { id } } },
      });
      if (usersCount > 0) {
        throw new ConflictException('Cannot rename role because some users have this role');
      }

      const existing = await this.findByName(updateRoleDto.roleName);
      if (existing && existing.id !== id) {
        throw new ConflictException(`Role "${updateRoleDto.roleName}" already exists`);
      }
    }

    return this.prisma.role.update({
      where: { id },
      data: updateRoleDto,
    });
  }

  async delete(id: number) {
    const role = await this.findById(id);
    const usersCount = await this.prisma.user.count({
      where: {
        roles: {
          some: { id },
        },
      },
    });

    if (usersCount > 0) {
      throw new ConflictException(
        `Cannot delete role "${role.roleName}" because ${usersCount} user(s) have this role`,
      );
    }

    return this.prisma.role.delete({
      where: { id },
    });
  }
}