import type { PrismaClient } from '../client/client';

const ROLE_DEFINITIONS = [
  {
    roleName: 'user',
    description: 'Utilisateur standard - Utilisateur de base du système',
  },
  {
    roleName: 'admin',
    description: 'Administrateur - Accès complet au système',
  },
  {
    roleName: 'agency_owner',
    description: "Propriétaire d'agence - Gère une agence",
  },
  {
    roleName: 'relay_point_representative',
    description: 'Représentant de point de relais - Gère les points de relais',
  },
  {
    roleName: 'transporter',
    description: 'Transporteur - Gère les livraisons et transports',
  },
] as const;

export async function seedRoles(prisma: PrismaClient): Promise<void> {
  for (const role of ROLE_DEFINITIONS) {
    await prisma.role.upsert({
      where: { roleName: role.roleName },
      update: { description: role.description },
      create: {
        roleName: role.roleName,
        description: role.description,
      },
    });
  }
}

