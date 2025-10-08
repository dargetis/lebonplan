import { PrismaClient } from './client/client';

// Configuration de la base de données
process.env.POSTGRES_DATABASE_URL = process.env.POSTGRES_DATABASE_URL || 'postgresql://lebonplan:lebonplan@127.0.0.1:5432/lebonplan-users';

const prisma = new PrismaClient();

async function seedRoles() {
    console.log('🌱 Seeding all roles...');

    await prisma.$connect();

    const roles = [
        {
            roleName: 'user',
            description: 'Utilisateur standard - Utilisateur de base du système'
        },
        {
            roleName: 'admin',
            description: 'Administrateur - Accès complet au système'
        },
        {
            roleName: 'transporter',
            description: 'Transporteur - Gère les livraisons et transports'
        },
        {
            roleName: 'relay_point_representative',
            description: 'Représentant de point de relais - Gère les points de relais'
        },
        {
            roleName: 'agency_owner',
            description: 'Propriétaire d\'agence - Gère une agence de voyage'
        }
    ];

    console.log(`📋 Creating/updating ${roles.length} roles...`);

    for (const role of roles) {
        const created = await prisma.role.upsert({
            where: { roleName: role.roleName },
            update: {
                description: role.description // Mettre à jour la description si elle a changé
            },
            create: role,
        });
        console.log(`✅ Role "${role.roleName}" created/updated:`, {
            id: created.id,
            roleName: created.roleName,
            description: created.description
        });
    }

    // Afficher tous les rôles existants
    const allRoles = await prisma.role.findMany({
        orderBy: { roleName: 'asc' }
    });

    console.log('\n📊 All roles in database:');
    allRoles.forEach(role => {
        console.log(`  - ${role.roleName} (ID: ${role.id}): ${role.description}`);
    });

    console.log('\n🎉 Roles seeding completed!');

    await prisma.$disconnect();
}

seedRoles()
    .catch((e) => {
        console.error('❌ Error seeding roles:', e);
        process.exit(1);
    });
