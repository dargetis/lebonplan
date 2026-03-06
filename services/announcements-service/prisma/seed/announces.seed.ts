import { PrismaClient } from '../client/client';

const prisma = new PrismaClient();

type CategoryPath = string[];

async function findCategoryIdByPath(path: CategoryPath): Promise<string> {
  let parentId: string | null = null;
  let currentId: string | null = null;

  for (const name of path) {
    const found: { id: string } | null = await prisma.category.findFirst({
      where: { name, parentId },
      select: { id: true },
    });

    if (!found) {
      throw new Error(`Category path not found: ${path.join(' > ')}`);
    }

    currentId = found.id;
    parentId = found.id;
  }

  if (!currentId) {
    throw new Error(`Invalid category path: ${path.join(' > ')}`);
  }

  return currentId;
}

function buildSeller(id: number, email: string, username: string) {
  return {
    id,
    username,
    email,
    rate: 4.7,
    rateCount: 18,
    profilePicture: null,
  };
}

async function main(): Promise<void> {
  const now = new Date();

  const seller1 = buildSeller(52, 'seller1@lebonplan.cm', 'seller1');
  const seller2 = buildSeller(53, 'seller2@lebonplan.cm', 'seller2');

  const categories: Record<string, string> = {
    laptop: await findCategoryIdByPath(['Informatique', 'Ordinateurs Portables']),
    smartphoneAndroid: await findCategoryIdByPath([
      'Téléphones et Tablettes',
      'Smartphones',
      'Android',
    ]),
    tv: await findCategoryIdByPath(['Électronique', 'TV & Audio', 'Téléviseurs']),
    shoes: await findCategoryIdByPath(['Mode et Accessoires', 'Chaussures']),
    sofa: await findCategoryIdByPath(['Maison et Électroménager', 'Meubles', 'Salon']),
  };

  const announcements = [
    {
      title: 'MacBook Air M2 13 pouces',
      description: 'Ordinateur portable léger et puissant, idéal pour les étudiants et pros.',
      fullDescription:
        'MacBook Air M2 13 pouces, 8Go/256Go. Autonomie excellente, parfait pour bureautique et dev.',
      price: 1200,
      discount: 0,
      stockQuantity: 3,
      condition: 'Neuf',
      city: 'Douala',
      district: 'Bonapriso',
      brand: 'Apple',
      categoryId: categories.laptop,
      tags: ['ordinateur', 'portable', 'mac'],
      depositAddressId: 'seed-deposit-address-seller1',
      seller: seller1,
      createdAt: now,
      updatedAt: now,
    },
    {
      title: 'Lenovo ThinkPad T14 (i5 / 16Go / 512Go)',
      description: 'PC pro robuste, clavier top, idéal bureau/études.',
      fullDescription:
        'ThinkPad T14, i5, 16Go RAM, SSD 512Go. Très bon état, chargeur inclus.',
      price: 650,
      discount: 50,
      stockQuantity: 2,
      condition: 'Très bon état',
      city: 'Yaoundé',
      district: 'Bastos',
      brand: 'Lenovo',
      categoryId: categories.laptop,
      tags: ['thinkpad', 'ordinateur', 'pro'],
      depositAddressId: 'seed-deposit-address-seller2',
      seller: seller2,
      createdAt: now,
      updatedAt: now,
    },
    {
      title: 'Samsung Galaxy A54 5G',
      description: 'Smartphone Android fluide avec bel écran AMOLED.',
      fullDescription:
        'Galaxy A54 5G, 128Go. Batterie solide, triple capteur, idéal au quotidien.',
      price: 220,
      discount: 0,
      stockQuantity: 6,
      condition: 'Neuf',
      city: 'Douala',
      district: 'Akwa',
      brand: 'Samsung',
      categoryId: categories.smartphoneAndroid,
      tags: ['smartphone', 'android', 'samsung'],
      depositAddressId: 'seed-deposit-address-seller1',
      seller: seller1,
      createdAt: now,
      updatedAt: now,
    },
    {
      title: 'TV Smart 55" 4K (Android TV)',
      description: 'Téléviseur 55 pouces 4K, Netflix/YouTube, HDR.',
      fullDescription:
        'Smart TV 55 pouces 4K. Wi‑Fi, HDMI, USB. Idéal salon, image nette.',
      price: 380,
      discount: 20,
      stockQuantity: 4,
      condition: 'Neuf',
      city: 'Yaoundé',
      district: 'Odza',
      brand: 'TCL',
      categoryId: categories.tv,
      tags: ['tv', '4k', 'smart'],
      depositAddressId: 'seed-deposit-address-seller2',
      seller: seller2,
      createdAt: now,
      updatedAt: now,
    },
    {
      title: 'Canapé 3 places (tissu gris) – confortable',
      description: 'Canapé 3 places, assise confortable, état propre.',
      fullDescription:
        'Canapé 3 places tissu gris. Idéal salon. Dimensions sur demande.',
      price: 160,
      discount: 0,
      stockQuantity: 1,
      condition: 'Bon état',
      city: 'Douala',
      district: 'Bonamoussadi',
      brand: null,
      categoryId: categories.sofa,
      tags: ['maison', 'meuble', 'canape'],
      depositAddressId: 'seed-deposit-address-seller1',
      seller: seller1,
      createdAt: now,
      updatedAt: now,
    },
    {
      title: 'Chaussures baskets (homme) – pointure 42',
      description: 'Baskets confortables, pour tous les jours.',
      fullDescription:
        'Baskets pointure 42. Très peu portées, semelle nickel. Photos disponibles.',
      price: 25,
      discount: 0,
      stockQuantity: 1,
      condition: 'Très bon état',
      city: 'Yaoundé',
      district: 'Mvan',
      brand: 'Nike',
      categoryId: categories.shoes,
      tags: ['mode', 'chaussures', 'baskets'],
      depositAddressId: 'seed-deposit-address-seller2',
      seller: seller2,
      createdAt: now,
      updatedAt: now,
    },
  ];

  // Idempotent-ish: skip creation if same title already exists
  for (const a of announcements) {
    const exists = await prisma.announcement.findFirst({
      where: { title: a.title },
      select: { id: true },
    });
    if (!exists) {
      await prisma.announcement.create({ data: a });
    }
  }

  console.log(`✅ Données de test ajoutées (${announcements.length} annonces ensured).`);
}

void main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error('❌ Erreur de seed', e);
    void prisma.$disconnect();
    process.exit(1);
  });
