// prisma/announces.seed.ts
import { PrismaClient } from '@generated/prisma';

const prisma = new PrismaClient();

async function main() {
  await prisma.announcement.createMany({
    data: [
      {
        title: 'MacBook Air M2 13 pouces',
        description:
          'Ordinateur portable léger et puissant, idéal pour les étudiants et professionnels.',
        fullDescription:
          'Ordinateur portable léger et puissant, idéal pour les étudiants et professionnels.',
        price: 1200,
        discount: 0,
        stockQuantity: 5,
        condition: 'Neuf',
        city: 'Douala',
        district: 'Bonapriso',
        brand: 'Apple',
        categoryId: '67d16f0a588d4e035bfc7e0a',
        tags: ['ordinateur', 'portable', 'mac'],
        depositAddressId: '000000000000000000000001', // Placeholder address ID - doit être remplacé par une vraie adresse
        seller: {
          id: 52,
          username: 'user_8j8ibu9m6k',
          email: 'user@example.com',
          rate: 4.8,
          rateCount: 35,
          profilePicture: null,
        },
        updatedAt: new Date(),
      },
      {
        title: 'Samsung Galaxy S23',
        description:
          'Smartphone haut de gamme avec écran AMOLED et triple capteur photo.',
        fullDescription:
          'Smartphone haut de gamme avec écran AMOLED et triple capteur photo.',
        price: 850,
        discount: 0,
        stockQuantity: 10,
        condition: 'Neuf',
        city: 'Yaoundé',
        district: 'Bastos',
        brand: 'Samsung',
        categoryId: '67d1722b2da9d1d54b04bad5',
        tags: ['smartphone', 'android', 'galaxy'],
        depositAddressId: '000000000000000000000002', // Placeholder address ID - doit être remplacé par une vraie adresse
        seller: {
          id: 52,
          username: 'user_8j8ibu9m6k',
          email: 'user@example.com',
          rate: 4.8,
          rateCount: 35,
          profilePicture: null,
        },
        updatedAt: new Date(),
      },
    ],
  });

  console.log('✅ Données de test ajoutées');
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error('❌ Erreur de seed', e);
    prisma.$disconnect();
    process.exit(1);
  });
