import { ConflictException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt-payload.interface';
import { ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { UsersService } from 'src/users/users.service';

@Injectable()
export class AuthService {
  private notificationClient: ClientProxy;
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private userService: UsersService, 
  ) {}

  // --- INSCRIPTION ---
  async register(dto: RegisterDto) {
    const { email, password } = dto;

    // Vérifier si l'email est déjà pris
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email déjà utilisé');
    }

    // Hasher le mot de passe
    const hash = await bcrypt.hash(password, 10);

    // Upsert le rôle par défaut "user"
    const defaultRole = await this.prisma.role.upsert({
      where: { roleName: "user" },
      update: {},
      create: {
        roleName: 'user',
        description: 'Rôle utilisateur standard',
      },
    });

    // Créer l'utilisateur, en le connectant au rôle "user"
    const user = await this.userService.createUser(email, hash, defaultRole.id)
    return await this.userService.sendWelcomeEmail(user);
  }

  // --- CONNEXION ---
  async login(dto: LoginDto) {
    const { email, password } = dto;

    // Chercher l'utilisateur + ses rôles
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { roles: true },
    });
    if (!user) {
      throw new NotFoundException("L'utilisateur n'existe pas !");
    }

    // Vérifier le mot de passe
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Identifiants invalides');
    }

    // Générer le token en incluant tous les rôles
    const payload = {
      id: user.id,
      email: user.email,
      roles: user.roles.map(r => r.roleName),
    };
    const token = this.jwtService.sign(payload);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        roles: user.roles.map(r => r.roleName),
      },
    };
  }


  async validateUser(payload: JwtPayload) {
    // On veut recharger l'utilisateur en base, pour avoir la liste de ses rôles
    const user = this.prisma.user.findUnique({
      where: { id: payload.id },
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

    return user;
  }
}
