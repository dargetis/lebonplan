import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthProvider, UserStatus } from '@generated/prisma';
import { JwtPayload } from '@lebonplan/shared-auth';
import { Veridot, VeridotError, VeridotErrorCode } from '@veridot/core';
import * as bcrypt from 'bcryptjs';
import { KAFKA_EVENTS, KafkaProducerService } from '@lebonplan/shared-kafka';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from '../prisma.service';
import { RedisService } from '../redis/redis.service';
import { UserDto } from '../users/dto/user.dto';
import { UsersService } from '../users/users.service';
import { apiResponse } from '../common/responses/api-response.util';
import { ApiResponse } from '../common/responses/api-response.interface';
import { generateCode } from './helpers/auth.utils';
import { hashPassword } from './helpers/password.helper';
import { LoginDto } from './dto/login.dto';
import { LoginProviderDto } from './dto/login-provider.dto';
import { RegisterDto } from './dto/register.dto';
import {
  GoogleIdTokenVerifierService,
  VerifiedGoogleIdentity,
} from './google-id-token-verifier.service';
import { UsersVeridotRuntime } from './veridot.runtime';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private static readonly MIN_AUTH_TOKEN_TTL_SECONDS = 2 * 60 * 60;

  constructor(
    private readonly prisma: PrismaService,
    private readonly userService: UsersService,
    private readonly redisService: RedisService,
    private readonly veridot: Veridot,
    private readonly veridotRuntime: UsersVeridotRuntime,
    private readonly kafkaProducer: KafkaProducerService,
    private readonly googleIdTokenVerifier: GoogleIdTokenVerifierService,
  ) {}

  async register(dto: RegisterDto) {
    const { email, password } = dto;
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('Email déjà utilisé');
    }

    const hash = await hashPassword(password);
    const role = await this.getOrCreateDefaultRole();
    const user = await this.userService.createUser(email, hash, role.id);
    const code = generateCode();
    await this.redisService.setCode(email, code, 600);
    await this.sendNotification(
      'SEND_WELCOME',
      user,
      code,
      'welcome-email',
      'Bienvenue sur LEBONPLAN 🎉',
    );

    return apiResponse({
      data: {
        email: user.email,
        nextStep: 'verify_email',
      },
      message: 'Inscription réussie. Veuillez vérifier votre email.',
    });
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { roles: true },
    });

    if (
      !user ||
      !user.passwordHash ||
      !(await bcrypt.compare(dto.password, user.passwordHash))
    ) {
      throw new NotFoundException('Identifiants invalides !');
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException('Email non vérifié !');
    }

    if (user.status !== UserStatus.active) {
      throw new UnauthorizedException(
        'Compte désactivé. Contactez l’administrateur.',
      );
    }

    return this.buildAuthSuccessResponse(user, dto.stayConnected !== false);
  }

  async loginWithProvider(dto: LoginProviderDto) {
    if (dto.provider !== 'google') {
      throw new BadRequestException('Provider non supporté.');
    }

    const identity = await this.googleIdTokenVerifier.verifyIdToken(dto.token);
    const user = await this.findOrProvisionGoogleUser(identity);

    return this.buildAuthSuccessResponse(user, true);
  }

  async refreshSession(refreshToken: string) {
    try {
      const { accessToken, refreshToken: newRefreshToken } =
        await this.veridot.refresh(
          refreshToken,
          this.veridotRuntime.buildRefreshConfigurer(
            this.getAuthTokenTtlSeconds(),
          ),
        );

      return apiResponse({
        data: {
          token: accessToken,
          refreshToken: newRefreshToken,
        },
        message: 'Session actualisée',
      });
    } catch (error) {
      if (VeridotError.is(error)) {
        this.logger.warn(
          `[refreshSession] Refresh token error: ${error.code} - ${error.message}`,
        );

        switch (error.code) {
          case VeridotErrorCode.REFRESH_REUSED:
            throw new UnauthorizedException(
              'Refresh token réutilisé — reconnectez-vous.',
            );
          case VeridotErrorCode.REFRESH_REVOKED:
            throw new UnauthorizedException(
              'Session révoquée — reconnectez-vous.',
            );
          case VeridotErrorCode.REFRESH_EXPIRED:
            throw new UnauthorizedException(
              'Session expirée — reconnectez-vous.',
            );
          default:
            throw new UnauthorizedException('Refresh token invalide.');
        }
      }

      throw error;
    }
  }

  async logout(refreshToken: string) {
    await this.veridot.revokeRefreshToken(refreshToken);

    return apiResponse({
      message: 'Déconnexion réussie',
    });
  }

  async verifyAccount(
    email: string,
    code: string,
  ): Promise<{ message: string }> {
    const user = await this.getUserByEmailOrFail(email);
    const storedCode = await this.redisService.getCode(email);

    if (storedCode !== code) {
      throw new UnauthorizedException('Code incorrect ou expiré');
    }

    if (user.emailVerified) {
      return { message: 'Compte déjà vérifié' };
    }

    await this.prisma.user.update({
      where: { email },
      data: { emailVerified: true },
    });
    await this.redisService.deleteCode(email);

    return apiResponse({
      message: 'Compte vérifié avec succès ✅',
    });
  }

  async resendVerificationCode(email: string): Promise<{ message: string }> {
    const user = await this.getUserByEmailOrFail(email);

    if (user.emailVerified) {
      return { message: 'Ce compte est déjà vérifié.' };
    }

    const code = generateCode();
    await this.redisService.setCode(email, code);

    const userDto = plainToInstance(UserDto, user);
    await this.sendNotification(
      'SEND_WELCOME',
      userDto,
      code,
      'welcome-email',
      'Votre code de vérification',
    );

    return apiResponse({
      message: 'Un nouveau code de vérification a été envoyé.',
    });
  }

  async sendForgetPasswordEmail(email: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    const message =
      'Si cet email existe, un code de réinitialisation a été envoyé.';

    if (!user) {
      this.logger.warn(`Demande reset pour email inconnu : ${email}`);
      return { message };
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    await this.redisService.setCode(`password-reset:${email}`, otpCode, 900);
    const userDto = plainToInstance(UserDto, user);

    await this.sendNotification(
      'SEND_PASSWORD_RESET',
      userDto,
      otpCode,
      'password-reset-email',
      'Votre code de réinitialisation 🔑',
    );
    this.logger.log(`OTP envoyé pour réinitialisation : ${email}`);

    return apiResponse({ message });
  }

  async verifyResetCode(
    email: string,
    otp: string,
  ): Promise<ApiResponse<{ token: string }>> {
    const storedOtp = await this.redisService.getCode(
      `password-reset:${email}`,
    );
    if (storedOtp !== otp) {
      throw new UnauthorizedException('Code incorrect ou expiré.');
    }

    const user = await this.getUserByEmailOrFail(email);
    const payload: JwtPayload = {
      sub: String(user.id),
      id: user.id,
      email: user.email,
      purpose: 'reset_password',
    };

    const { accessToken } = await this.veridot.sign(
      payload,
      this.veridotRuntime.buildResetPasswordConfigurer(600),
    );

    return apiResponse({
      data: { token: accessToken },
      message:
        'Code validé. Vous pouvez maintenant réinitialiser votre mot de passe.',
    });
  }

  async resetPasswordWithToken(token: string, newPassword: string) {
    try {
      const payload: JwtPayload = await this.veridot.verify(token);

      if (payload.purpose !== 'reset_password') {
        throw new UnauthorizedException('Jeton invalide pour cette opération.');
      }

      const hashedPassword = await hashPassword(newPassword);
      await this.prisma.user.update({
        where: { id: payload.id },
        data: { passwordHash: hashedPassword },
      });

      return apiResponse({
        message: 'Mot de passe réinitialisé avec succès ✅',
      });
    } catch (error) {
      this.logger.warn(
        `Reset password token verification failed: ${(error as Error).message}`,
      );
      return apiResponse({ message: 'Jeton invalide ou expiré !' });
    }
  }

  async resetPasswordWithOTP(
    email: string,
    otp: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const storedOtp = await this.redisService.getCode(
      `password-reset:${email}`,
    );

    if (storedOtp !== otp) {
      throw new UnauthorizedException('Code incorrect ou expiré.');
    }

    const hashedPassword = await hashPassword(newPassword);
    await this.prisma.user.update({
      where: { email },
      data: { passwordHash: hashedPassword },
    });
    await this.redisService.deleteCode(`password-reset:${email}`);

    return apiResponse({
      message: 'Mot de passe réinitialisé avec succès ✅',
    });
  }

  async validateUser(payload: JwtPayload) {
    return this.prisma.user.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        email: true,
        phone: true,
        profilePicture: true,
        roles: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  private async getOrCreateDefaultRole() {
    return this.prisma.role.upsert({
      where: { roleName: 'user' },
      update: {},
      create: { roleName: 'user', description: 'Utilisateur standard' },
    });
  }

  private async findOrProvisionGoogleUser(
    identity: VerifiedGoogleIdentity,
  ) {
    const existingIdentity = await this.prisma.authIdentity.findUnique({
      where: {
        provider_providerUserId: {
          provider: AuthProvider.google,
          providerUserId: identity.providerUserId,
        },
      },
      include: {
        user: {
          include: { roles: true },
        },
      },
    });

    if (existingIdentity) {
      this.assertUserCanLogin(existingIdentity.user);
      return existingIdentity.user;
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: identity.email },
      include: {
        roles: true,
        authIdentities: {
          where: { provider: AuthProvider.google },
        },
      },
    });

    if (existingUser) {
      this.assertUserCanLogin(existingUser);

      if (existingUser.authIdentities.length > 0) {
        throw new ConflictException(
          'Ce compte est déjà lié à un autre identifiant Google.',
        );
      }

      const updatedUser = await this.prisma.$transaction(async (tx) => {
        await tx.authIdentity.create({
          data: {
            provider: AuthProvider.google,
            providerUserId: identity.providerUserId,
            userId: existingUser.id,
          },
        });

        return tx.user.update({
          where: { id: existingUser.id },
          data: {
            emailVerified: true,
            profilePicture:
              existingUser.profilePicture ?? identity.picture ?? null,
          },
          include: { roles: true },
        });
      });

      return updatedUser;
    }

    const role = await this.getOrCreateDefaultRole();
    const createdUser = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: identity.email,
          emailVerified: true,
          passwordHash: null,
          profilePicture: identity.picture ?? null,
          roles: { connect: [{ id: role.id }] },
          username: await this.generateUniqueUsernameCandidate(identity.email),
        },
        include: { roles: true },
      });

      await tx.authIdentity.create({
        data: {
          provider: AuthProvider.google,
          providerUserId: identity.providerUserId,
          userId: user.id,
        },
      });

      return user;
    });

    return createdUser;
  }

  private async buildAuthSuccessResponse(
    user: {
      id: number;
      email: string;
      username: string;
      roles: Array<{ roleName: string }>;
    },
    stayConnected: boolean,
  ) {
    const payload = {
      sub: String(user.id),
      id: user.id,
      username: user.username,
      email: user.email,
      roles: user.roles.map((role) => role.roleName),
      purpose: 'auth' as const,
    };

    const { accessToken, refreshToken } =
      await this.veridot.signWithRefreshToken(
        payload,
        {
          subject: String(user.id),
          configure: () =>
            this.veridotRuntime.buildSessionConfigurer(
              { id: user.id },
              this.getAuthTokenTtlSeconds(),
            ),
        },
      );

    return apiResponse({
      data: {
        token: accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          roles: payload.roles,
        },
        stayConnected,
      },
      message: 'Connexion réussie',
    });
  }

  private assertUserCanLogin(user: {
    status: UserStatus;
  }) {
    if (user.status !== UserStatus.active) {
      throw new UnauthorizedException(
        'Compte désactivé. Contactez l’administrateur.',
      );
    }
  }

  private async generateUniqueUsernameCandidate(email: string): Promise<string> {
    const base = email
      .split('@')[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 20) || 'user';

    const prefix = base.length > 0 ? base : 'user';

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const suffix =
        attempt === 0
          ? ''
          : `_${Math.random().toString(36).slice(2, 2 + attempt + 4)}`;
      const candidate = `${prefix}${suffix}`.slice(0, 30);
      const existing = await this.prisma.user.findFirst({
        where: {
          username: { equals: candidate, mode: 'insensitive' as any },
        },
        select: { id: true },
      });

      if (!existing) {
        return candidate;
      }
    }

    throw new ConflictException(
      'Impossible de générer un nom d’utilisateur unique pour ce compte.',
    );
  }

  private async getUserByEmailOrFail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { roles: true },
    });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }
    return user;
  }

  private async sendNotification(
    action: string,
    user: UserDto,
    code: string,
    templateName: string,
    subject: string,
  ) {
    const event = {
      type: 'EMAIL',
      action,
      data: {
        userId: user.id,
        email: user.email,
        subject,
        templateName,
        variables: { code, username: user.username, userEmail: user.email },
      },
    };

    await this.kafkaProducer.emit(
      KAFKA_EVENTS['notifications-service'].NOTIFICATION_SEND,
      {
        notificationType: event.type,
        action: event.action,
        userId: event.data.userId,
        email: event.data.email,
        subject: event.data.subject,
        templateName: event.data.templateName,
        variables: event.data.variables,
      },
    );
    this.logger.log(`Notification (${action}) envoyée à ${user.email}`);
  }

  private getAuthTokenTtlSeconds(): number {
    const configuredTtl = this.parseDurationToSeconds(
      process.env.VDOT_ACCESS_TOKEN_TTL,
    );

    return Math.max(
      configuredTtl ?? AuthService.MIN_AUTH_TOKEN_TTL_SECONDS,
      AuthService.MIN_AUTH_TOKEN_TTL_SECONDS,
    );
  }

  private parseDurationToSeconds(raw?: string): number | null {
    if (!raw) {
      return null;
    }

    const value = raw.trim().replace(/^['"]|['"]$/g, '');
    const match = value.match(/^(\d+)([smhd])$/i);
    if (!match) {
      return null;
    }

    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multiplierByUnit: Record<string, number> = {
      s: 1,
      m: 60,
      h: 60 * 60,
      d: 24 * 60 * 60,
    };

    return amount * multiplierByUnit[unit];
  }
}
