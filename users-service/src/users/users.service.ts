import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';
import { UserDto } from './dto/user.dto';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) { }

  // Récupérer tous les utilisateurs
  async findAll(): Promise<any[]> {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        phone: true,
        profilePicture: true,
        createdAt: true,
        updatedAt: true,
        roles: true,
      }
    });
  }

  // Récupérer un utilisateur par son ID
  async findById(id: number): Promise<UserDto> {
    const user = this.prisma.user.findUnique({
      where: { id },
      include: { roles: true },
    });

    return plainToInstance(UserDto, user)
  }

  // Mise à jour du profil utilisateur
  async updateProfile(id: number, phone: string, profilePicture: string): Promise<any> {
    return this.prisma.user.update({
      where: { id },
      data: {
        phone,
        profilePicture,
      },
    });
  }

  async resetPassword(oldPass: string, newPass: string, userId: number): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const isMatch = await bcrypt.compare(oldPass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Ancien mot de passe incorrect');
    }

    const hashedNewPassword = await bcrypt.hash(newPass, 10);

    // Mettre à jour le mot de passe
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashedNewPassword },
    });

    return true;
  }

  async verifyEmail(token: string): Promise<boolean> {
    try {
      // Décodez le token et récupérez l'ID utilisateur
      const decoded = jwt.verify(token, process.env.JWT_SECRET) as { id: number };

      // Valider l'ID dans le token
      const user = await this.prisma.user.findUnique({
        where: { id: decoded.id },
      });

      if (!user) {
        throw new Error('Utilisateur non trouvé');
      }

      // Marquer l'email comme vérifié
      await this.prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
      });

      return true;
    } catch (error) {
      throw new Error('Token invalide ou expiré');
    }
  }

  async addRole(role: string, userId: number): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const roleRecord = await this.prisma.role.findUnique({ where: { roleName: role } });
    if (!roleRecord) {
      throw new NotFoundException('Rôle non trouvé');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        roles: {
          connect: { id: roleRecord.id },
        },
      },
    });

    return 
  }

  async removeRole(role: string, userId: number): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    const roleRecord = await this.prisma.role.findUnique({ where: { roleName: role } });
    if (!roleRecord) {
      throw new NotFoundException('Rôle non trouvé');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        roles: {
          disconnect: { id: roleRecord.id },
        },
      },
    });
  }

  async listRoles(userId: number): Promise<any[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: true },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    return user.roles;
  }


}
