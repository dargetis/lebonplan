import { Test, TestingModule } from '@nestjs/testing';
import { Veridot } from '@veridot/core';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { AuthService } from '../auth.service';
import { PrismaService } from '../../prisma.service';
import { UsersService } from '../../users/users.service';
import { RedisService } from '../../redis/redis.service';
import {
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createMock } from '@golevelup/ts-jest';
import * as bcrypt from 'bcryptjs';
import { RegisterDto } from '../dto/register.dto';
import { Role } from '@generated/prisma';
import {
  createMockUser,
  createMockUserDto,
} from '../../../test/mocks/mock-user.helper';
import { LoginDto } from '../dto/login.dto';
import { LoginProviderDto } from '../dto/login-provider.dto';
import { GoogleIdTokenVerifierService } from '../google-id-token-verifier.service';
import { UsersVeridotRuntime } from '../veridot.runtime';

jest.mock('bcryptjs');

const mockVeridot = {
  sign: jest.fn().mockResolvedValue({ accessToken: 'mocked-token' }),
  signWithRefreshToken: jest.fn().mockResolvedValue({
    accessToken: 'mocked-token',
    refreshToken: 'mocked-refresh-token',
  }),
  refresh: jest.fn().mockResolvedValue({
    accessToken: 'mocked-token',
    refreshToken: 'mocked-refresh-token',
  }),
  revokeRefreshToken: jest.fn().mockResolvedValue(undefined),
  verify: jest.fn(),
};

const mockKafkaClient = {
  emit: jest.fn().mockResolvedValue(true),
};

const mockVeridotRuntime = {
  buildSessionConfigurer: jest.fn(),
  buildRefreshConfigurer: jest.fn(),
  buildResetPasswordConfigurer: jest.fn(),
};

const mockGoogleIdTokenVerifier = {
  verifyIdToken: jest.fn(),
};

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;
  let userService: UsersService;
  let redisService: RedisService;
  let googleIdTokenVerifier: GoogleIdTokenVerifierService;

  const registerDto: RegisterDto = {
    email: 'test@example.com',
    password: 'password123',
  };

  const loginDto: LoginDto = {
    email: 'test@example.com',
    password: 'password123',
  };

  const loginProviderDto: LoginProviderDto = {
    provider: 'google',
    token: 'google-id-token',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: createMock<PrismaService>() },
        { provide: UsersService, useValue: createMock<UsersService>() },
        { provide: RedisService, useValue: createMock<RedisService>() },
        { provide: KafkaProducerService, useValue: mockKafkaClient },
        { provide: Veridot, useValue: mockVeridot },
        { provide: UsersVeridotRuntime, useValue: mockVeridotRuntime },
        {
          provide: GoogleIdTokenVerifierService,
          useValue: mockGoogleIdTokenVerifier,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get(PrismaService);
    userService = module.get(UsersService);
    redisService = module.get(RedisService);
    googleIdTokenVerifier = module.get(GoogleIdTokenVerifierService);
  });

  describe('register', () => {
    it('should register a new user successfully (no return value)', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.role, 'upsert').mockResolvedValue({
        id: 1,
        roleName: 'user',
        description: 'test',
      } as Role);
      jest
        .spyOn(userService, 'createUser')
        .mockResolvedValue(createMockUserDto());
      jest.spyOn(redisService, 'setCode').mockResolvedValue();
      const emitSpy = jest.spyOn(mockKafkaClient, 'emit');
      jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashedPassword' as never);

      // Act
      const result = await service.register(registerDto);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(userService.createUser).toHaveBeenCalledWith(
        registerDto.email,
        'hashedPassword',
        1,
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(redisService.setCode).toHaveBeenCalledWith(
        registerDto.email,
        expect.any(String),
        600,
      );

      expect(emitSpy).toHaveBeenCalledWith(
        'notifications.notification.send',
        expect.objectContaining({
          notificationType: 'EMAIL',
          action: 'SEND_WELCOME',
          email: registerDto.email,
        }),
      );

      expect(result).toEqual(
        expect.objectContaining({
          statusCode: 200,
          message: 'Inscription réussie. Veuillez vérifier votre email.',
          data: {
            email: registerDto.email,
            nextStep: 'verify_email',
          },
        }),
      );
    });

    it('should throw ConflictException if email already exists', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(createMockUser());

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('login', () => {
    it('should return token and user on valid credentials', async () => {
      const user = createMockUser({
        emailVerified: true,
        roles: [{ id: 1, roleName: 'user', description: 'description' }],
      });
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue({ ...user });
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);

      const result = await service.login(loginDto);

      expect(result).toEqual({
        data: {
          token: 'mocked-token',
          refreshToken: 'mocked-refresh-token',
          user: {
            id: user.id,
            email: user.email,
            roles: user.roles.map((r) => r.roleName),
          },
          stayConnected: true,
        },
        message: 'Connexion réussie',
        statusCode: 200,
      });
    });

    it('should throw if credentials are invalid', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);
      await expect(service.login(loginDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw if email is not verified', async () => {
      const user = createMockUser({
        emailVerified: false,
        roles: [{ id: 1, roleName: 'user', description: 'description' }],
      });

      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never); // mot de passe valide

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('logout', () => {
    it('should revoke the refresh token family', async () => {
      const result = await service.logout('refresh-token');

      expect(mockVeridot.revokeRefreshToken).toHaveBeenCalledWith(
        'refresh-token',
      );
      expect(result).toEqual({
        data: null,
        message: 'Déconnexion réussie',
        statusCode: 200,
      });
    });
  });

  describe('loginWithProvider', () => {
    it('should create a Google identity session for a new user', async () => {
      const role = {
        id: 1,
        roleName: 'user',
        description: 'description',
      } as Role;
      const createdUser = createMockUser({
        email: 'google@example.com',
        emailVerified: true,
        passwordHash: null,
      });

      jest.spyOn(prisma.authIdentity, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.role, 'upsert').mockResolvedValue(role);
      jest.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) =>
        callback({
          user: {
            create: jest.fn().mockResolvedValue(createdUser),
          },
          authIdentity: {
            create: jest.fn().mockResolvedValue(undefined),
          },
        }),
      );
      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(null);
      mockGoogleIdTokenVerifier.verifyIdToken.mockResolvedValue({
        provider: 'google',
        providerUserId: 'google-sub-1',
        email: 'google@example.com',
        emailVerified: true,
        picture: 'https://example.com/avatar.png',
      });

      const result = await service.loginWithProvider(loginProviderDto);

      expect(googleIdTokenVerifier.verifyIdToken).toHaveBeenCalledWith(
        loginProviderDto.token,
      );
      expect(result).toEqual({
        data: {
          token: 'mocked-token',
          refreshToken: 'mocked-refresh-token',
          user: {
            id: createdUser.id,
            email: createdUser.email,
            roles: createdUser.roles.map((item) => item.roleName),
          },
          stayConnected: true,
        },
        message: 'Connexion réussie',
        statusCode: 200,
      });
    });

    it('should attach Google identity to an existing email account', async () => {
      const user = createMockUser({
        email: 'existing@example.com',
        emailVerified: false,
        authIdentities: [],
      });
      const linkedUser = createMockUser({
        ...user,
        emailVerified: true,
      });

      jest.spyOn(prisma.authIdentity, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user as any);
      jest.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) =>
        callback({
          authIdentity: {
            create: jest.fn().mockResolvedValue(undefined),
          },
          user: {
            update: jest.fn().mockResolvedValue(linkedUser),
          },
        }),
      );
      mockGoogleIdTokenVerifier.verifyIdToken.mockResolvedValue({
        provider: 'google',
        providerUserId: 'google-sub-2',
        email: 'existing@example.com',
        emailVerified: true,
      });

      const result = await service.loginWithProvider(loginProviderDto);

      expect(result.data?.user?.email).toBe('existing@example.com');
    });

    it('should reject an existing blocked account during Google sign-in', async () => {
      const blockedUser = createMockUser({
        email: 'blocked@example.com',
        status: 'blocked' as any,
        authIdentities: [],
      });

      jest.spyOn(prisma.authIdentity, 'findUnique').mockResolvedValue(null);
      jest
        .spyOn(prisma.user, 'findUnique')
        .mockResolvedValue(blockedUser as any);
      mockGoogleIdTokenVerifier.verifyIdToken.mockResolvedValue({
        provider: 'google',
        providerUserId: 'google-sub-3',
        email: 'blocked@example.com',
        emailVerified: true,
      });

      await expect(service.loginWithProvider(loginProviderDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('verifyAccount', () => {
    const email = 'test@example.com';
    const code = '123456';

    it('should verify account successfully when code matches', async () => {
      const user = createMockUser({ emailVerified: false });

      jest
        .spyOn(service as any, 'getUserByEmailOrFail')
        .mockResolvedValue(user);
      jest.spyOn(redisService, 'getCode').mockResolvedValue(code);
      jest
        .spyOn(prisma.user, 'update')
        .mockResolvedValue({ ...user, emailVerified: true });
      jest.spyOn(redisService, 'deleteCode').mockResolvedValue();

      const result = await service.verifyAccount(email, code);

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { email },
        data: { emailVerified: true },
      });

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(redisService.deleteCode).toHaveBeenCalledWith(email);
      expect(result).toEqual({
        data: null,
        message: 'Compte vérifié avec succès ✅',
        statusCode: 200,
      });
    });

    it('should throw if verification code is invalid or expired', async () => {
      const user = createMockUser({ emailVerified: false });

      jest
        .spyOn(service as any, 'getUserByEmailOrFail')
        .mockResolvedValue(user);
      jest.spyOn(redisService, 'getCode').mockResolvedValue('invalid-code');

      await expect(service.verifyAccount(email, '123456')).rejects.toThrow(
        'Code incorrect ou expiré',
      );
    });

    it('should return success message if account is already verified', async () => {
      const user = createMockUser({ emailVerified: true });

      jest
        .spyOn(service as any, 'getUserByEmailOrFail')
        .mockResolvedValue(user);
      jest.spyOn(redisService, 'getCode').mockResolvedValue('123456');

      const result = await service.verifyAccount(email, '123456');

      expect(result).toEqual({ message: 'Compte déjà vérifié' });
    });
  });

  describe('resetPasswordWithOTP', () => {
    const email = 'test@example.com';
    const otp = '123456';
    const newPassword = 'newSecurePassword';

    it('should reset password successfully if OTP is correct', async () => {
      jest.spyOn(redisService, 'getCode').mockResolvedValue(otp);
      jest.spyOn(prisma.user, 'update').mockResolvedValue(createMockUser());
      jest.spyOn(redisService, 'deleteCode').mockResolvedValue();

      const result = await service.resetPasswordWithOTP(
        email,
        otp,
        newPassword,
      );

      const expectedUpdateArgs: Parameters<typeof prisma.user.update>[0] = {
        where: { email },
        data: { passwordHash: expect.any(String) as unknown as string },
      };

      expect(prisma.user.update).toHaveBeenCalledWith(expectedUpdateArgs);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(redisService.deleteCode).toHaveBeenCalledWith(
        `password-reset:${email}`,
      );
      expect(result).toEqual({
        data: null,
        message: 'Mot de passe réinitialisé avec succès ✅',
        statusCode: 200,
      });
    });

    it('should throw if OTP is incorrect', async () => {
      jest.spyOn(redisService, 'getCode').mockResolvedValue('wrong-code');

      await expect(
        service.resetPasswordWithOTP(email, otp, newPassword),
      ).rejects.toThrow('Code incorrect ou expiré.');
    });
  });

  describe('resendVerificationCode', () => {
    const email = 'test@example.com';
    const mockUser = createMockUser({ emailVerified: false });

    it('should resend verification code if account is not yet verified', async () => {
      jest
        .spyOn(service as any, 'getUserByEmailOrFail')
        .mockResolvedValue(mockUser);
      jest.spyOn(redisService, 'setCode').mockResolvedValue();
      const sendNotificationSpy = jest
        .spyOn(service as any, 'sendNotification')
        .mockResolvedValue(undefined);

      const result = await service.resendVerificationCode(email);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(redisService.setCode).toHaveBeenCalledWith(
        email,
        expect.any(String),
      );
      expect(sendNotificationSpy).toHaveBeenCalledWith(
        'SEND_WELCOME',
        expect.any(Object),
        expect.any(String),
        'welcome-email',
        'Votre code de vérification',
      );
      expect(result).toEqual({
        data: null,
        message: 'Un nouveau code de vérification a été envoyé.',
        statusCode: 200,
      });
    });

    it('should return message if account is already verified', async () => {
      const verifiedUser = createMockUser({ emailVerified: true });

      jest
        .spyOn(service as any, 'getUserByEmailOrFail')
        .mockResolvedValue(verifiedUser);

      const result = await service.resendVerificationCode(email);

      expect(result).toEqual({ message: 'Ce compte est déjà vérifié.' });
    });
  });

  describe('validateUser', () => {
    it('should return user with selected fields', async () => {
      const payload = {
        id: 1,
        email: 'test@example.com',
        roles: ['user'],
        purpose: 'auth',
      };

      const user = createMockUser();

      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user);

      const result = await service.validateUser(payload);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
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

      expect(result).toEqual(user);
    });
  });
});
