import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../users.service';
import { PrismaService } from '../../prisma.service';
import { KafkaProducerService } from '@lebonplan/shared-kafka';
import { createMock } from '@golevelup/ts-jest';
import { of } from 'rxjs';
import * as bcrypt from 'bcryptjs';
import {
  ConflictException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { STORAGE } from '@lebonplan/shared-storage';
import {
  createMockUser,
  createMockRole,
} from '../../../test/mocks/mock-user.helper';
import { User } from '@generated/prisma';

jest.mock('bcryptjs');

describe('UsersService', () => {
  let service: UsersService;
  let prisma: PrismaService;

  const mockKafkaClient = {
    emit: jest.fn().mockReturnValue(of(true)),
  };

  beforeEach(async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: createMock<PrismaService>() },
        { provide: KafkaProducerService, useValue: mockKafkaClient },
        {
          provide: STORAGE,
          useValue: {
            disk: jest.fn().mockReturnValue({
              write: jest.fn().mockResolvedValue(undefined),
              publicUrl: jest.fn().mockReturnValue('https://cdn.example.com/avatar.png'),
            }),
          },
        },
      ],
    }).compile();

    service = module.get(UsersService);
    prisma = module.get(PrismaService);
  });

  /* ------------------------------------------------------------------ */
  describe('findAll', () => {
    it('should return users mapped to DTO', async () => {
      const users = [createMockUser()];
      jest.spyOn(prisma.user, 'findMany').mockResolvedValue(users as User[]);

      const result = await service.findAll();

      expect(result[0]).toEqual(
        expect.objectContaining({ id: users[0].id, email: users[0].email }),
      );
    });

    it('should throw BadRequestException on prisma error', async () => {
      jest.spyOn(prisma.user, 'findMany').mockRejectedValue(new Error('db'));
      await expect(service.findAll()).rejects.toThrow();
    });
  });

  /* ------------------------------------------------------------------ */
  describe('createUser', () => {
    const role = createMockRole();

    it('should create a user and return DTO', async () => {
      const payload = createMockUser({ email: 'a@b.com' });
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.user, 'create').mockResolvedValue(payload);
      const result = await service.createUser(
        'a@b.com',
        'hash',
        role.id,
        'toto',
      );
      expect(result).toMatchObject({ email: 'a@b.com' });
    });

    it('should throw ConflictException if email exists', async () => {
      jest
        .spyOn(prisma.user, 'findUnique')
        .mockResolvedValue(createMockUser({ email: 'a@b.com' }));
      await expect(
        service.createUser('a@b.com', 'hash', role.id),
      ).rejects.toThrow(ConflictException);
    });

    it('should create a provider user without local password', async () => {
      const payload = createMockUser({
        email: 'google@b.com',
        passwordHash: null,
        emailVerified: true,
      });
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.user, 'create').mockResolvedValue(payload);

      const result = await service.createUser('google@b.com', null, role.id, {
        emailVerified: true,
        profilePicture: 'https://example.com/avatar.png',
      });

      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            email: 'google@b.com',
            passwordHash: null,
            emailVerified: true,
            profilePicture: 'https://example.com/avatar.png',
          }),
        }),
      );
      expect(result.email).toBe('google@b.com');
    });
  });

  /* ------------------------------------------------------------------ */
  describe('resetPassword', () => {
    const user = createMockUser();

    it('should reset password successfully', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user as User);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
      jest.spyOn(bcrypt, 'hash').mockResolvedValue('newHash' as never);
      jest.spyOn(prisma.user, 'update').mockResolvedValue(user as User);

      const result = await service.resetPassword('old', 'new', user.id);
      expect(result).toBe(true);
    });

    it('should throw UnauthorizedException if old password mismatch', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user as User);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);
      await expect(
        service.resetPassword('old', 'new', user.id),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw NotFoundException if user not found', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);
      await expect(service.resetPassword('old', 'new', 99)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should reject reset when no local password exists', async () => {
      jest
        .spyOn(prisma.user, 'findUnique')
        .mockResolvedValue(createMockUser({ passwordHash: null }) as User);

      await expect(service.resetPassword('old', 'new', 1)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  /* ------------------------------------------------------------------ */
  describe('updateProfile', () => {
    it('should upload profile picture and publish outbox payload', async () => {
      const currentUser = createMockUser({ username: 'current-user' });
      const updatedUser = createMockUser({
        username: 'updated-user',
        profilePicture: 'https://cdn.example.com/avatar.png',
      });
      const tx = {
        user: {
          update: jest.fn().mockResolvedValue(updatedUser),
        },
        outboxEvent: {
          create: jest.fn().mockResolvedValue(undefined),
        },
      };

      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(currentUser as User);
      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(null);
      jest.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => callback(tx));

      const result = await service.updateProfile(
        currentUser.id,
        { username: 'updated-user', phone: '+237600000000' },
        {
          originalname: 'avatar.png',
          mimetype: 'image/png',
          size: 1024,
          buffer: Buffer.from('avatar'),
        },
      );

      expect(tx.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: currentUser.id },
          data: expect.objectContaining({
            username: 'updated-user',
            phone: '+237600000000',
            profilePicture: 'https://cdn.example.com/avatar.png',
          }),
        }),
      );
      expect(tx.outboxEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            type: 'USER_UPDATED',
            payload: expect.objectContaining({
              userId: currentUser.id,
              profilePicture: 'https://cdn.example.com/avatar.png',
            }),
          }),
        }),
      );
      expect(result).toMatchObject({
        username: 'updated-user',
        profilePicture: 'https://cdn.example.com/avatar.png',
      });
    });

    it('should reject a non-image profile picture', async () => {
      const currentUser = createMockUser({ username: 'current-user' });
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(currentUser as User);

      await expect(
        service.updateProfile(
          currentUser.id,
          { username: 'current-user' },
          {
            originalname: 'avatar.pdf',
            mimetype: 'application/pdf',
            size: 1024,
            buffer: Buffer.from('avatar'),
          },
        ),
      ).rejects.toThrow('La photo de profil doit être une image valide.');
    });
  });

  /* ------------------------------------------------------------------ */
  describe('addRole / removeRole', () => {
    it('should throw NotFoundException if role not found (add)', async () => {
      jest.spyOn(prisma.role, 'findUnique').mockResolvedValue(null);
      await expect(service.addRole('ghost', 1)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if role not found (remove)', async () => {
      jest.spyOn(prisma.role, 'findUnique').mockResolvedValue(null);
      await expect(service.removeRole('ghost', 1)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  /* ------------------------------------------------------------------ */
  describe('listRoles', () => {
    it('should return roles array', async () => {
      const user = createMockUser({ roles: [createMockRole()] });
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user);
      const result = await service.listRoles(1);
      expect(result).toEqual(user.roles);
    });

    it('should throw NotFoundException if user not found', async () => {
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);
      await expect(service.listRoles(1)).rejects.toThrow(NotFoundException);
    });
  });
});
