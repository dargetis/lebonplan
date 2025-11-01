// prisma/seed-categories.ts
import { PrismaClient } from '@generated/prisma';

const prisma = new PrismaClient();

async function main() {
  const now = new Date();

  const topCategories = await prisma.category.createMany({
    data: [
      {
        name: 'Informatique',
        description: 'Ordinateurs, composants, périphériques',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Téléphones et Tablettes',
        description: 'Smartphones, accessoires et tablettes',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Mode et Accessoires',
        description: 'Vêtements et accessoires tendance',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Maison et Électroménager',
        description: 'Appareils et mobilier pour la maison',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Beauté et Santé',
        description: 'Produits cosmétiques et soins',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Sport et Loisirs',
        description: 'Équipements et vêtements de sport',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Jeux et Jouets',
        description: 'Jouets pour enfants et jeux de société',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Auto et Moto',
        description: 'Accessoires et pièces pour véhicules',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Livres et Papeterie',
        description: 'Livres, fournitures scolaires et bureau',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Bricolage et Jardin',
        description: 'Outils, matériaux, mobilier extérieur',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Alimentation et Boissons',
        description: 'Épicerie, produits frais, boissons',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Services & Prestations',
        description: 'Services, réparations, formations',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Produits Locaux',
        description: 'Produits traditionnels et artisanat africain',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Animaux',
        description: 'Nourriture, soins, accessoires pour animaux',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Jeux vidéo & Consoles',
        description: 'Consoles, manettes, jeux, accessoires',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Énergie & Équipements solaires',
        description: 'Panneaux, batteries, lampes solaires',
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Construction & Matériaux',
        description: 'Ciment, tôles, fer, peinture, outils',
        createdAt: now,
        updatedAt: now,
      },
    ],
  });

  const categories = await prisma.category.findMany({
    where: { parentId: null },
  });
  const getParent = (name: string) =>
    categories.find((c) => c.name === name)?.id;

  await prisma.category.createMany({
    data: [
      // Sous-catégories Informatique
      {
        name: 'Ordinateurs Portables',
        description: 'PC portables pour travail ou gaming',
        parentId: getParent('Informatique'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Composants PC',
        description: 'Carte mère, RAM, SSD, processeur',
        parentId: getParent('Informatique'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Périphériques',
        description: 'Claviers, souris, écrans',
        parentId: getParent('Informatique'),
        createdAt: now,
        updatedAt: now,
      },

      // Sous-catégories Téléphones et Tablettes
      {
        name: 'Smartphones',
        description: 'Android, iPhone, etc.',
        parentId: getParent('Téléphones et Tablettes'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Tablettes',
        description: 'Tablettes Android et iPads',
        parentId: getParent('Téléphones et Tablettes'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Accessoires Mobiles',
        description: 'Câbles, coques, écouteurs',
        parentId: getParent('Téléphones et Tablettes'),
        createdAt: now,
        updatedAt: now,
      },

      // Sous-catégories Mode et Accessoires
      {
        name: 'Vêtements Homme',
        description: 'T-shirts, chemises, pantalons',
        parentId: getParent('Mode et Accessoires'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Vêtements Femme',
        description: 'Robes, jupes, hauts',
        parentId: getParent('Mode et Accessoires'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Chaussures',
        description: 'Pour hommes, femmes et enfants',
        parentId: getParent('Mode et Accessoires'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Accessoires',
        description: 'Montres, sacs, ceintures',
        parentId: getParent('Mode et Accessoires'),
        createdAt: now,
        updatedAt: now,
      },

      // Sous-catégories Beauté
      {
        name: 'Maquillage',
        description: 'Fond de teint, rouge à lèvres',
        parentId: getParent('Beauté et Santé'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Soins de la peau',
        description: 'Crèmes, huiles, savons',
        parentId: getParent('Beauté et Santé'),
        createdAt: now,
        updatedAt: now,
      },

      // Sous-catégories Auto et Moto
      {
        name: 'Pièces Auto',
        description: 'Filtres, plaquettes, ampoules',
        parentId: getParent('Auto et Moto'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Accessoires Moto',
        description: 'Casques, gants, antivols',
        parentId: getParent('Auto et Moto'),
        createdAt: now,
        updatedAt: now,
      },

      // Sous-catégories Jeux vidéo & Consoles
      {
        name: 'Consoles',
        description: 'PS5, Xbox, Nintendo',
        parentId: getParent('Jeux vidéo & Consoles'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Jeux Vidéo',
        description: 'FIFA, Call of Duty, etc.',
        parentId: getParent('Jeux vidéo & Consoles'),
        createdAt: now,
        updatedAt: now,
      },

      // Sous-catégories Animaux
      {
        name: 'Alimentation Animale',
        description: 'Croquettes, pâtée, os',
        parentId: getParent('Animaux'),
        createdAt: now,
        updatedAt: now,
      },
      {
        name: 'Soins pour Animaux',
        description: 'Shampoings, produits vétérinaires',
        parentId: getParent('Animaux'),
        createdAt: now,
        updatedAt: now,
      },
    ],
  });

  console.log('✅ Catégories principales et sous-catégories créées.');
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error('❌ Erreur seed catégories', e);
    prisma.$disconnect();
    process.exit(1);
  });
