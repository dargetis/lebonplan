import { AuthIdentity, Role, User } from '@generated/prisma';
import { UserDto } from '../../src/users/dto/user.dto';
import { plainToInstance } from 'class-transformer';

type UserWithRoles = User & { roles: Role[]; authIdentities?: AuthIdentity[] };

export const createMockUser = (
  override?: Partial<UserWithRoles>,
): UserWithRoles => ({
  id: 1,
  email: 'test@example.com',
  username: 'testuser',
  passwordHash: 'hashedPassword',
  phone: null,
  profilePicture: null,
  emailVerified: false,
  status: 'active',
  rate: 0,
  rateCount: 0,
  roles: [
    {
      id: 1,
      roleName: 'user',
      description: 'desc',
    },
  ],
  authIdentities: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...override,
});

export const createMockUserDto = (override?: Partial<UserDto>): UserDto =>
  plainToInstance(
    UserDto,
    {
      ...createMockUser(),
      ...override,
    },
    {
      excludeExtraneousValues: true,
    },
  );

export const createMockRole = (override?: Partial<Role>): Role => ({
  id: 1,
  roleName: 'user',
  description: 'Standard user',
  ...override,
});
