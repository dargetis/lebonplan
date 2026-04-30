import type { PrismaClient } from '../client/client';
import { hash } from 'bcryptjs';

type RoleRecord = { id: number; roleName: string };

type SeedUserSpec = {
  id: number;
  email: string;
  username: string;
  roleNames: string[];
};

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

export async function seedDevUsers(prisma: PrismaClient, password: string): Promise<void> {
  const passwordHash = await hash(password, 10);

  const specs: SeedUserSpec[] = [
    { id: 52, email: 'seller1@lebonplan.cm', username: 'seller1', roleNames: ['user'] },
    { id: 53, email: 'seller2@lebonplan.cm', username: 'seller2', roleNames: ['user'] },
    { id: 54, email: 'buyer1@lebonplan.cm', username: 'buyer1', roleNames: ['user'] },
    { id: 55, email: 'buyer2@lebonplan.cm', username: 'buyer2', roleNames: ['user'] },
    {
      id: 56,
      email: 'relay_point_representative1@lebonplan.cm',
      username: 'relay_point_representative1',
      roleNames: ['user', 'relay_point_representative'],
    },
    {
      id: 57,
      email: 'transporter1@lebonplan.cm',
      username: 'transporter1',
      roleNames: ['user', 'transporter'],
    },
    {
      id: 58,
      email: 'agency_owner1@lebonplan.cm',
      username: 'agency_owner1',
      roleNames: ['user', 'agency_owner'],
    },
  ];

  const uniqueRoleNames = Array.from(new Set(specs.flatMap((s) => s.roleNames)));
  const roleIds = await getRoleIds(prisma, uniqueRoleNames);
  const roleIdByName = new Map(uniqueRoleNames.map((name, idx) => [name, roleIds[idx]]));

  for (const spec of specs) {
    const connectIds = spec.roleNames.map((name) => {
      const id = roleIdByName.get(name);
      if (typeof id !== 'number') {
        throw new TypeError(`Missing role id for ${name}`);
      }
      return { id };
    });

    await prisma.user.upsert({
      where: { email: spec.email },
      update: {
        username: spec.username,
        passwordHash,
        emailVerified: true,
        roles: { set: connectIds },
      },
      create: {
        id: spec.id,
        email: spec.email,
        username: spec.username,
        passwordHash,
        emailVerified: true,
        roles: { connect: connectIds },
      },
    });
  }

  console.log(`Dev users seed completed (${specs.length} users ensured).`);
}

