import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ConflictException
} from '@nestjs/common';
import { UserDto } from './dto/user.dto';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import { ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import { firstValueFrom } from 'rxjs';
import { customAlphabet } from 'nanoid';
import { PrismaService } from '../prisma.service';


@Injectable()
export class UsersService {
  private notificationClient: ClientProxy;
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService
  ) {
    this.notificationClient = ClientProxyFactory.create({
      transport: Transport.KAFKA,
      options: {
        client: {
          brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
        },
        consumer: {
          groupId: 'users-notification-group',
        },
      },
    }) as unknown as ClientProxy;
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
          phone: true,
          profilePicture: true,
          createdAt: true,
          updatedAt: true,
          roles: true,
        }
      });
      return plainToInstance(UserDto, users);
    } catch (error) {
      this.logger.error('Erreur lors de la récupération des utilisateurs', error);
      throw new BadRequestException('Impossible de récupérer les utilisateurs.');
    }
  }

  /**
   * Créer un utilisateur
   */
  async createUser(email: string, password: string, roleId: number, username?: string): Promise<UserDto> {
    const nanoid = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 10);

    try {
      const existingUser = await this.prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        throw new ConflictException('Cet email est déjà utilisé.');
      }

      const user = await this.prisma.user.create({
        data: {
          email,
          username: username ?? `user_${nanoid()}`,
          passwordHash: password,
          roles: { connect: [{ id: roleId }] },
        }
      });

      return plainToInstance(UserDto, user);
    } catch (error) {
      this.logger.error('Erreur lors de la création de l’utilisateur', error);
      throw new BadRequestException('Impossible de créer l’utilisateur.');
    }
  }

  /**
   * Envoyer un email de bienvenue
   */
  async sendWelcomeEmail(user: UserDto): Promise<{ message: string }> {
    try {
      const token = this.jwtService.sign({ id: user.id, email: user.email });

      const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

      const notificationEvent = {
        type: 'EMAIL',
        action: 'SEND_VERIFICATION',
        data: {
          userId: user.id,
          email: user.email,
          subject: "Email de bienvenue !",
          templateName: 'welcome-email',
          variables: { verificationLink, userEmail: user.email },
        },
      };

      await firstValueFrom(this.notificationClient.emit('notifications_topic', notificationEvent));
      this.logger.log(`Email de bienvenue envoyé à ${user.email}`);

      return { message: 'Un email de vérification a été envoyé.' };
    } catch (error) {
      this.logger.error(`Erreur lors de l'envoi de l'email de bienvenue`, error);
      throw new BadRequestException('Échec de l’envoi de l’email de bienvenue.');
    }
  }

  /**
   * Récupérer un utilisateur par son ID
   */
  async findById(id: number): Promise<UserDto> {
    const user = await this.prisma.user.findUnique({ where: { id }, include: { roles: true } });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');
    return plainToInstance(UserDto, user);
  }

  /**
   * Mettre à jour le profil utilisateur
   */
  async updateProfile(id: number, phone: string, profilePicture: string): Promise<UserDto> {
    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: { phone, profilePicture },
    });
    return plainToInstance(UserDto, updatedUser);
  }

  /**
   * Réinitialiser le mot de passe
   */
  async resetPassword(oldPass: string, newPass: string, userId: number): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');

    const isMatch = await bcrypt.compare(oldPass, user.passwordHash);
    if (!isMatch) throw new UnauthorizedException('Ancien mot de passe incorrect');

    const hashedNewPassword = await bcrypt.hash(newPass, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashedNewPassword },
    });

    return true;
  }

  /**
   * Vérifier l'email d'un utilisateur
   */
  async verifyEmail(token: string): Promise<boolean> {
    try {
      const decoded = this.jwtService.verify(token);
      const user = await this.prisma.user.findUnique({ where: { id: decoded.id } });

      if (!user) throw new NotFoundException('Utilisateur non trouvé');

      await this.prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
      });

      return true;
    } catch (error) {
      this.logger.error('Erreur lors de la vérification du token', error);
      throw new UnauthorizedException('Token invalide ou expiré');
    }
  }

  /**
   * Ajouter un rôle à un utilisateur
   */
  async addRole(role: string, userId: number): Promise<void> {
    const roleRecord = await this.prisma.role.findUnique({ where: { roleName: role } });
    if (!roleRecord) throw new NotFoundException('Rôle non trouvé');

    await this.prisma.user.update({
      where: { id: userId },
      data: { roles: { connect: { id: roleRecord.id } } },
    });
  }

  /**
   * Supprimer un rôle d’un utilisateur
   */
  async removeRole(role: string, userId: number): Promise<void> {
    const roleRecord = await this.prisma.role.findUnique({ where: { roleName: role } });
    if (!roleRecord) throw new NotFoundException('Rôle non trouvé');

    await this.prisma.user.update({
      where: { id: userId },
      data: { roles: { disconnect: { id: roleRecord.id } } },
    });
  }

  /**
   * Lister les rôles d’un utilisateur
   */
  async listRoles(userId: number): Promise<any[]> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { roles: true } });
    if (!user) throw new NotFoundException('Utilisateur non trouvé');

    return user.roles;
  }
}
