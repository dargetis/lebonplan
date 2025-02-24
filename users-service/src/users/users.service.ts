import { Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';
import { UserDto } from './dto/user.dto';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import { firstValueFrom } from 'rxjs';
import { customAlphabet } from 'nanoid';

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

  // Créer un utilisateur
  async createUser(email: string, password: string, roleId: number, username?: string): Promise<UserDto> {

    const nanoid = customAlphabet('abcdefghijklmnopqrstuvwxyz0123456789', 10);

    const user = await this.prisma.user.create({
      data: {
        email,
        username: username ?? `user_${nanoid()}`,
        passwordHash: password,
        roles: {
          connect: [{ id: roleId }],
        },
      }
    });
    return plainToInstance(UserDto, user)
  }

  // Envoyer un email de bienvennue
  async sendWelcomeEmail(user: UserDto): Promise<{ message: string }> {
    // Générer le token
    const payload = {
      id: user.id,
      email: user.email,
    };
    const token = this.jwtService.sign(payload);

    // Construire le lien de vérification
    const verificationLink = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    const notificationEvent = {
      type: 'EMAIL',
      action: 'SEND_VERIFICATION',
      data: {
        userId: user.id,
        email: user.email,
        subject: "Email de bienvenue !",
        templateName: 'welcome-email',
        variables: {
          verificationLink,
          userEmail: user.email,
        },
      },
    };

    // Publier l'événement sur le topic Kafka "notifications_topic"
    await firstValueFrom(this.notificationClient.emit('notifications_topic', notificationEvent));
    this.logger.log(`Notification event sent for user ${user.id}`);

    return { message: 'Utilisateur créé, un email de vérification a été envoyé.' };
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
      console.log("Token reçu:", token);
      const decoded = this.jwtService.verify(token) as { id: number };
      console.log("Token décodé:", decoded);
      const user = await this.prisma.user.findUnique({
        where: { id: decoded.id },
      });
      if (!user) {
        throw new Error('Utilisateur non trouvé');
      }
      await this.prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true },
      });
      return true;
    } catch (error: any) {
      console.error("Erreur lors de la vérification du token:", error.message);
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
