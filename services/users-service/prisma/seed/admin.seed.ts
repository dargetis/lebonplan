import type { PrismaClient } from '../client/client';
import { hash } from 'bcryptjs';

type RoleRecord = { id: number; roleName: string };

async function getRoleIds(prisma: PrismaClient, roleNames: string[]): Promise<number[]> {
  const recordsUnknown: unknown = await prisma.role.findMany({
    where: { roleName: { in: roleNames } },
    select: { id: true, roleName: true },
  });
  if (!Array.isArray(recordsUnknown)) {
    throw new TypeError('Invalid roles payload received from Prisma.');
  }

  const records: RoleRecord[] = recordsUnknown.filter(
    (item): item is RoleRecord =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as { id?: unknown }).id === 'number' &&
      typeof (item as { roleName?: unknown }).roleName === 'string',
  );

  const ids = roleNames
    .map((name) => records.find((r) => r.roleName === name)?.id)
    .filter((id): id is number => typeof id === 'number');

  if (ids.length !== roleNames.length) {
    throw new Error(`Missing required roles: ${roleNames.join(', ')}`);
  }

  return ids;
}

export async function seedAdminUser(prisma: PrismaClient, adminPassword: string): Promise<void> {
  const adminHash = await hash(adminPassword, 10);
  const [userRoleId, adminRoleId] = await getRoleIds(prisma, ['user', 'admin']);

  await prisma.user.upsert({
    where: { email: 'admin@lebonplan.cm' },
    update: {
      passwordHash: adminHash,
      emailVerified: true,
      roles: {
        set: [{ id: userRoleId }, { id: adminRoleId }],
      },
    },
    create: {
      email: 'admin@lebonplan.cm',
      username: 'admin',
      passwordHash: adminHash,
      emailVerified: true,
      roles: {
        connect: [{ id: userRoleId }, { id: adminRoleId }],
      },
    },
  });
}

