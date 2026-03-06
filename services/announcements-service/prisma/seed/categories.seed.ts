import { PrismaClient, type Category } from '../client/client';

type CategoryNode = {
  name: string;
  description?: string;
  image?: string;
  children?: CategoryNode[];
};

// Note: on conserve les catégories historiques (top-level) présentes dans l'ancien seed,
// puis on enrichit avec des sous/sous-sous catégories (électronique, vêtements, meubles, etc.)
const CATEGORY_TREE: CategoryNode[] = [
  {
    name: 'Informatique',
    description: 'Ordinateurs, composants, périphériques',
    children: [
      { name: 'Ordinateurs Portables', description: 'PC portables pour travail ou gaming' },
      { name: 'Ordinateurs de Bureau', description: 'PC fixes, unités centrales, packs' },
      { name: 'Composants PC', description: 'Carte mère, RAM, SSD, processeur' },
      { name: 'Périphériques', description: 'Claviers, souris, écrans' },
      { name: 'Réseau & Wi‑Fi', description: 'Routeurs, switches, répéteurs' },
    ],
  },
  {
    name: 'Téléphones et Tablettes',
    description: 'Smartphones, accessoires et tablettes',
    children: [
      {
        name: 'Smartphones',
        description: 'Android, iPhone, etc.',
        children: [
          { name: 'Android', description: 'Smartphones Android' },
          { name: 'iPhone', description: 'Apple iPhone' },
        ],
      },
      { name: 'Tablettes', description: 'Tablettes Android et iPads' },
      { name: 'Accessoires Mobiles', description: 'Câbles, coques, écouteurs' },
    ],
  },
  {
    name: 'Mode et Accessoires',
    description: 'Vêtements et accessoires tendance',
    children: [
      {
        name: 'Vêtements Homme',
        description: 'T-shirts, chemises, pantalons',
        children: [
          { name: 'T‑shirts', description: 'T‑shirts et polos' },
          { name: 'Chemises', description: 'Chemises et hauts' },
          { name: 'Pantalons', description: 'Jeans, chinos, pantalons' },
        ],
      },
      {
        name: 'Vêtements Femme',
        description: 'Robes, jupes, hauts',
        children: [
          { name: 'Robes', description: 'Robes et ensembles' },
          { name: 'Jupes', description: 'Jupes et shorts' },
          { name: 'Hauts', description: 'Tops, blouses, t‑shirts' },
        ],
      },
      { name: 'Chaussures', description: 'Pour hommes, femmes et enfants' },
      { name: 'Accessoires', description: 'Montres, sacs, ceintures' },
    ],
  },
  {
    name: 'Maison et Électroménager',
    description: 'Appareils et mobilier pour la maison',
    children: [
      {
        name: 'Meubles',
        description: 'Salon, chambre, bureau, rangement',
        children: [
          { name: 'Salon', description: 'Canapés, tables basses, TV' },
          { name: 'Chambre', description: 'Lits, matelas, armoires' },
          { name: 'Bureau', description: 'Bureaux, chaises, rangements' },
          { name: 'Rangement', description: 'Étagères, commodes, boîtes' },
        ],
      },
      { name: 'Décoration', description: 'Luminaires, tapis, rideaux, cadres' },
      {
        name: 'Électroménager',
        description: 'Cuisine, entretien, petit électroménager',
        children: [
          { name: 'Gros électroménager', description: 'Frigos, machines, cuisinières' },
          { name: 'Petit électroménager', description: 'Mixeurs, cafetières, micro‑ondes' },
        ],
      },
    ],
  },
  {
    name: 'Beauté et Santé',
    description: 'Produits cosmétiques et soins',
    children: [
      { name: 'Maquillage', description: 'Fond de teint, rouge à lèvres' },
      { name: 'Soins de la peau', description: 'Crèmes, huiles, savons' },
      { name: 'Cheveux', description: 'Shampoings, soins, accessoires' },
      { name: 'Parfums', description: 'Parfums homme et femme' },
    ],
  },
  {
    name: 'Sport et Loisirs',
    description: 'Équipements et vêtements de sport',
    children: [
      { name: 'Fitness', description: 'Haltères, tapis, accessoires' },
      { name: 'Football', description: 'Maillots, crampons, ballons' },
      { name: 'Vélos', description: 'VTT, route, accessoires' },
    ],
  },
  { name: 'Jeux et Jouets', description: 'Jouets pour enfants et jeux de société' },
  {
    name: 'Auto et Moto',
    description: 'Accessoires et pièces pour véhicules',
    children: [
      { name: 'Pièces Auto', description: 'Filtres, plaquettes, ampoules' },
      { name: 'Accessoires Auto', description: 'Housses, chargeurs, supports' },
      { name: 'Accessoires Moto', description: 'Casques, gants, antivols' },
    ],
  },
  { name: 'Livres et Papeterie', description: 'Livres, fournitures scolaires et bureau' },
  { name: 'Bricolage et Jardin', description: 'Outils, matériaux, mobilier extérieur' },
  { name: 'Alimentation et Boissons', description: 'Épicerie, produits frais, boissons' },
  { name: 'Services & Prestations', description: 'Services, réparations, formations' },
  { name: 'Produits Locaux', description: 'Produits traditionnels et artisanat africain' },
  {
    name: 'Animaux',
    description: 'Nourriture, soins, accessoires pour animaux',
    children: [
      { name: 'Alimentation Animale', description: 'Croquettes, pâtée, os' },
      { name: 'Soins pour Animaux', description: 'Shampoings, produits vétérinaires' },
    ],
  },
  {
    name: 'Jeux vidéo & Consoles',
    description: 'Consoles, manettes, jeux, accessoires',
    children: [
      { name: 'Consoles', description: 'PlayStation, Xbox, Nintendo, etc.' },
      { name: 'Jeux Vidéo', description: 'Jeux, licences et accessoires' },
      { name: 'Accessoires Gaming', description: 'Manettes, casques, abonnements' },
    ],
  },
  { name: 'Énergie & Équipements solaires', description: 'Panneaux, batteries, lampes solaires' },
  { name: 'Construction & Matériaux', description: 'Ciment, tôles, fer, peinture, outils' },
  // Ajout grand public (nouveau) : hiérarchie plus riche sans supprimer l'existant
  {
    name: 'Électronique',
    description: 'TV, audio, photo, accessoires',
    children: [
      {
        name: 'TV & Audio',
        description: 'Téléviseurs, home-cinéma, enceintes, casques',
        children: [
          { name: 'Téléviseurs', description: 'LED, OLED, QLED, Smart TV' },
          { name: 'Enceintes', description: 'Bluetooth, hi‑fi, barres de son' },
          { name: 'Casques & Écouteurs', description: 'Casques filaires et sans fil' },
        ],
      },
      {
        name: 'Photo & Vidéo',
        description: 'Appareils photo, caméras, drones, accessoires',
        children: [
          { name: 'Appareils Photo', description: 'Reflex, hybride, compact' },
          { name: 'Caméras', description: 'Action cam, caméscopes' },
          { name: 'Accessoires Photo', description: 'Trépieds, cartes mémoire, objectifs' },
        ],
      },
    ],
  },
];

async function ensureCategory(
  prisma: PrismaClient,
  node: Pick<CategoryNode, 'name' | 'description' | 'image'>,
  parentId: string | null,
): Promise<Category> {
  const existing = await prisma.category.findFirst({
    where: {
      name: node.name,
      parentId,
    },
  });

  if (existing) {
    return existing;
  }

  return prisma.category.create({
    data: {
      name: node.name,
      description: node.description,
      image: node.image,
      parentId,
    },
  });
}

async function seedTree(
  prisma: PrismaClient,
  nodes: CategoryNode[],
  parentId: string | null,
): Promise<number> {
  let createdOrEnsured = 0;

  for (const node of nodes) {
    const category = await ensureCategory(prisma, node, parentId);
    createdOrEnsured += 1;

    if (node.children && node.children.length > 0) {
      createdOrEnsured += await seedTree(prisma, node.children, category.id);
    }
  }

  return createdOrEnsured;
}

export async function seedCategories(prisma: PrismaClient): Promise<void> {
  const total = await seedTree(prisma, CATEGORY_TREE, null);
  console.log(`✅ Categories seed done (${total} ensured).`);
}
