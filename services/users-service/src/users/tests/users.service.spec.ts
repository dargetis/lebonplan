import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../services/users.service';
import { PrismaService } from '../../prisma.service';
import { JwtService } from '@nestjs/jwt';
import { createMock } from '@golevelup/ts-jest';
import { of } from 'rxjs';
import * as bcrypt from 'bcryptjs';
import {
  ConflictException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createMockUser,
  createMockRole,
} from '../../../test/mocks/mock-user.helper';
import { User } from '@prisma/client';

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
        { provide: JwtService, useValue: createMock<JwtService>() },
        { provide: 'NOTIFICATION_SERVICE', useValue: mockKafkaClient },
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
