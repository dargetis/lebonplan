import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  Inject,
  BadGatewayException,
} from '@nestjs/common';
import { UserDto } from './dto/user.dto';
import { PublicUserDto } from './dto/public-user.dto';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import { firstValueFrom } from 'rxjs';
import { customAlphabet } from 'nanoid';
import { PrismaService } from '../prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { KAFKA_EVENTS, KafkaProducerService } from '@lebonplan/shared-kafka';
import { SearchUserDto } from './dto/search-user.dto';
import { STORAGE, type StorageRegistry } from '@lebonplan/shared-storage';

type UploadedImageFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

type CreateUserOptions = {
  username?: string;
  emailVerified?: boolean;
  profilePicture?: string | null;
};

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  private readonly mediaDiskName = process.env.USERS_MEDIA_DISK_NAME || 'media';

  constructor(
    private prisma: PrismaService,
    private readonly kafkaProducer: KafkaProducerService,
    @Inject(STORAGE)
    private readonly storage: StorageRegistry,
  ) {}

  private async uploadProfilePicture(
    userId: number,
    file: UploadedImageFile,
  ): Promise<string> {
    if (!file.mimetype?.startsWith('image/')) {
      throw new BadRequestException(
        'La photo de profil doit être une image valide.',
      );
    }

    const maxFileSize = 2 * 1024 * 1024;
    if (file.size > maxFileSize) {
      throw new BadRequestException(
        'La photo de profil doit faire moins de 2MB.',
      );
    }

    const sanitizedOriginalName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileName = `users/${userId}/${Date.now()}-${sanitizedOriginalName}`;

    try {
      const disk = this.storage.disk(this.mediaDiskName);
      await disk.write(fileName, file.buffer, { contentType: file.mimetype });
      return disk.publicUrl(fileName);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new BadGatewayException(
        `Impossible d'uploader la photo de profil (${message})`,
      );
    }
  }

  /**
   * Récupérer tous les utilisateurs
   */
  async findAll(): Promise<UserDto[]> {
    try {
      const users = await this.prisma.user.findMany({
        select: {
          id: true,
          email: true,
          username: true,
          phone: true,
          profilePicture: true,
          rate: true,
          rateCount: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          roles: true,
        },
      });
      return plainToInstance(UserDto, users);
    } catch (error) {
      this.logger.error(
        'Erreur lors de la récupération des utilisateurs',
        error,
      );
      throw new BadRequestException(
        'Impossible de récupérer les utilisateurs.',
      );
    }
  }

  /**
   * Rechercher des utilisateurs par nom d'utilisateur ou email
   * Accessible aux admins et agency_owners
   * Supporte la pagination et le filtre par rôle
   */
  async searchUsers(query: SearchUserDto): Promise<{ data: UserDto[]; total: number; page: number; limit: number }> {
    try {
      const { q, role, limit = 20, page = 1 } = query;
      const skip = (page - 1) * limit;

      const where: any = {};

      // Filtre par recherche textuelle
      if (q) {
        where.OR = [
          { username: { contains: q, mode: 'insensitive' as any } },
          { email: { contains: q, mode: 'insensitive' as any } },
        ];
      }

      // Filtre par rôle
      if (role) {
        where.roles = {
          some: {
            roleName: role,
          },
        };
      }

      // Compter le total pour la pagination
      const total = await this.prisma.user.count({ where });

      // Récupérer les utilisateurs avec pagination
      const users = await this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          username: true,
          phone: true,
          profilePicture: true,
          rate: true,
          rateCount: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          roles: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      });

      return {
        data: plainToInstance(UserDto, users),
        total,
        page,
        limit,
      };
    } catch (error) {
      this.logger.error('Erreur lors de la recherche d\'utilisateurs', error);
      throw new BadRequestException('Impossible de rechercher les utilisateurs.');
    }
  }

  /**
   * Créer un utilisateur
   */
  async createUser(
    email: string,
    passwordHash: string | null,
    roleId: number,
    options?: string | CreateUserOptions,
  ): Promise<UserDto> {
    const nanoid = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 10);
    const normalizedOptions =
      typeof options === 'string' ? { username: options } : (options ?? {});

    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
      });
      if (existingUser) {
        throw new ConflictException('Cet email est déjà utilisé.');
      }

      const user = await this.prisma.user.create({
        data: {
          email,
          username: normalizedOptions.username ?? `user_${nanoid()}`,
          passwordHash,
          emailVerified: normalizedOptions.emailVerified ?? false,
          profilePicture: normalizedOptions.profilePicture ?? null,
          roles: { connect: [{ id: roleId }] },
        },
      });
      return plainToInstance(UserDto, user);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      this.logger.error('Erreur lors de la création de l’utilisateur', error);
      throw new BadRequestException('Impossible de créer l’utilisateur.');
    }
  }

  /**
   * Récupérer un utilisateur par son ID
   */
  async findById(id: number): Promise<UserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: true },
    });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');
    return plainToInstance(UserDto, user);
  }

  async findPublicById(id: number): Promise<PublicUserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        profilePicture: true,
        rate: true,
        rateCount: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    return plainToInstance(PublicUserDto, user);
  }

  /**
   * Mettre à jour le statut d'un utilisateur (admin)
   * active = peut se connecter, blocked/restricted = connexion refusée
   */
  async updateStatus(userId: number, dto: UpdateUserStatusDto): Promise<UserDto> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { status: dto.status },
      include: { roles: true },
    });
    return plainToInstance(UserDto, user);
  }

  /**
   * Vérifier si un nom d'utilisateur est disponible (non pris par un autre utilisateur).
   * Le username du currentUser est considéré comme disponible.
   */
  async checkUsernameAvailability(
    username: string,
    currentUserId: number,
  ): Promise<{ available: boolean }> {
    if (!username?.trim()) {
      return { available: false };
    }
    const existing = await this.prisma.user.findFirst({
      where: {
        username: { equals: username.trim(), mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (!existing) return { available: true };
    if (existing.id === currentUserId) return { available: true };
    return { available: false };
  }

  /**
   * Mettre à jour le profil utilisateur
   */
  async updateProfile(
    id: number,
    updateProfileDto: UpdateProfileDto,
    profilePictureFile?: UploadedImageFile,
  ): Promise<UserDto> {
    const current = await this.prisma.user.findUnique({
      where: { id },
      select: { username: true },
    });
    if (!current) throw new NotFoundException('Utilisateur non trouvé');

    if (
      updateProfileDto.username != null &&
      updateProfileDto.username.trim() !== '' &&
      updateProfileDto.username.trim().toLowerCase() !== current.username?.toLowerCase()
    ) {
      const { available } = await this.checkUsernameAvailability(
        updateProfileDto.username.trim(),
        id,
      );
      if (!available) {
        throw new ConflictException('Ce nom d\'utilisateur est déjà pris.');
      }
    }

    const data: UpdateProfileDto = {};

    if (typeof updateProfileDto.username === 'string') {
      const username = updateProfileDto.username.trim();
      if (username) {
        data.username = username;
      }
    }

    if (typeof updateProfileDto.phone === 'string') {
      data.phone = updateProfileDto.phone.trim();
    }

    if (typeof updateProfileDto.profilePicture === 'string') {
      const profilePicture = updateProfileDto.profilePicture.trim();
      if (profilePicture) {
        data.profilePicture = profilePicture;
      }
    }

    if (profilePictureFile) {
      data.profilePicture = await this.uploadProfilePicture(id, profilePictureFile);
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id },
        data,
      });

      await tx.outboxEvent.create({
        data: {
          aggregate: 'User',
          type: 'USER_UPDATED',
          payload: {
            userId: updatedUser.id,
            username: updatedUser.username,
            email: updatedUser.email,
            profilePicture: updatedUser.profilePicture ?? null,
            rate: updatedUser.rate,
            rateCount: updatedUser.rateCount,
            occurredAt: new Date().toISOString(),
          },
        },
      });

      return updatedUser;
    });

    return plainToInstance(UserDto, user);
  }

  /**
   * Réinitialiser le mot de passe
   */
  async resetPassword(
    oldPass: string,
    newPass: string,
    userId: number,
  ): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');
    if (!user.passwordHash) {
      throw new UnauthorizedException(
        'Ce compte n’a pas encore de mot de passe local.',
      );
    }

    const isMatch = await bcrypt.compare(oldPass, user.passwordHash);
    if (!isMatch)
      throw new UnauthorizedException('Ancien mot de passe incorrect');

    const hashedNewPassword = await bcrypt.hash(newPass, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashedNewPassword },
    });

    return true;
  }

  /**
   * Ajouter un rôle à un utilisateur
   */
  async addRole(role: string, userId: number): Promise<void> {
    const roleRecord = await this.prisma.role.findUnique({
      where: { roleName: role },
    });
    if (!roleRecord) throw new NotFoundException('Rôle non trouvé');

    await this.prisma.user.update({
      where: { id: userId },
      data: { roles: { connect: { id: roleRecord.id } } },
    });
  }

  async ensureRole(role: string, userId: number): Promise<{
    assigned: boolean;
    alreadyHadRole: boolean;
    roles: string[];
  }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: true },
    });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');

    const roleRecord = await this.prisma.role.findUnique({
      where: { roleName: role },
    });
    if (!roleRecord) throw new NotFoundException('Rôle non trouvé');

    const alreadyHadRole = user.roles.some((item) => item.roleName === role);
    if (alreadyHadRole) {
      return {
        assigned: false,
        alreadyHadRole: true,
        roles: user.roles.map((item) => item.roleName),
      };
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { roles: { connect: { id: roleRecord.id } } },
      include: { roles: true },
    });

    return {
      assigned: true,
      alreadyHadRole: false,
      roles: updated.roles.map((item) => item.roleName),
    };
  }

  /**
   * Supprimer un rôle d’un utilisateur
   */
  async removeRole(role: string, userId: number): Promise<void> {
    const roleRecord = await this.prisma.role.findUnique({
      where: { roleName: role },
    });
    if (!roleRecord) throw new NotFoundException('Rôle non trouvé');

    await this.prisma.user.update({
      where: { id: userId },
      data: { roles: { disconnect: { id: roleRecord.id } } },
    });
  }

  /**
   * Retourner les contacts (id, email, username) de tous les utilisateurs avec le rôle admin
   */
  async getAdminContacts(): Promise<{ id: number; email: string; username: string }[]> {
    const users = await this.prisma.user.findMany({
      where: {
        roles: {
          some: { roleName: 'admin' }
        }
      },
      select: { id: true, email: true, username: true }
    });

    return users;
  }

  /**
   * Lister les rôles d’un utilisateur
   */
  async listRoles(userId: number): Promise<any[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: true },
    });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');

    return user.roles;
  }
}
