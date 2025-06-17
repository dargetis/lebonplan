# Guide de démarrage rapide pour le monorepo LeBonPlan

Ce guide vous aidera à comprendre et utiliser notre monorepo basé sur pnpm et Turborepo, même si vous n'avez jamais travaillé avec ces outils auparavant.

## Qu'est-ce qu'un monorepo?

Un monorepo est une stratégie de développement où le code de plusieurs projets est stocké dans un même dépôt. Dans notre cas, nous avons:
- Des microservices (dans le dossier `services/`)
- Des packages partagés (dans le dossier `packages/`)

## Prérequis

Avant de commencer, assurez-vous d'avoir installé:

1. **Node.js** (v18 ou supérieur recommandé)
2. **pnpm** (v10.11.0 ou supérieur)
   ```bash
   npm install -g pnpm@10.11.0
   ```

## Structure du projet

```
lebonplan/
├── packages/                # Packages partagés entre les services
│   ├── shared-kafka/        # Utilitaires Kafka partagés
│   └── shared-logging/      # Utilitaires de logging partagés
├── services/                # Microservices
│   ├── announcements-service/
│   ├── api-gateway/
│   ├── escrow-sales-service/
│   ├── logistics-service/
│   ├── notifications-service/
│   ├── payments-service/
│   └── users-service/
└── docker/                  # Configurations Docker
```

## Installation

Pour installer toutes les dépendances du monorepo:

```bash
pnpm install
```

Cette commande installe les dépendances pour tous les packages et services définis dans le workspace.

## Commandes principales

### Démarrer tous les services en mode développement

```bash
pnpm dev
```

### Démarrer un service spécifique

```bash
# Pour le service utilisateurs
pnpm dev:users

# Pour le service annonces
pnpm dev:announcements

# Pour le service escrow
pnpm dev:escrow

# Pour le service paiements
pnpm dev:payments

# Pour le service logistique
pnpm dev:logistics

# Pour le service notifications
pnpm dev:notifications

# Pour le service ventes
pnpm dev:sales
```

### Construire tous les packages et services

```bash
pnpm build
```

### Construire uniquement les packages partagés

```bash
pnpm build:shared
```

### Construire un service spécifique

```bash
pnpm build:users
pnpm build:announcements
# etc.
```

### Gestion de la base de données

```bash
# Configuration initiale des bases de données
pnpm db:setup

# Réinitialisation des bases de données
pnpm db:reset
```

### Linting et tests

```bash
# Exécuter les linters
pnpm lint

# Exécuter les tests
pnpm test

# Formater le code
pnpm format
```

## Comprendre les outils

### pnpm

pnpm est un gestionnaire de paquets rapide et économe en espace disque. Dans notre monorepo, il gère les dépendances et les workspaces.

Le fichier `pnpm-workspace.yaml` définit la structure du workspace:
```yaml
packages:
  - services/*
  - packages/*
```

Cela indique à pnpm que tous les dossiers dans `services/` et `packages/` sont des packages individuels avec leurs propres dépendances.

### Turborepo

Turborepo est un système de build haute performance pour les monorepos JavaScript/TypeScript. Il:
- Exécute les tâches en parallèle
- Met en cache les résultats pour accélérer les builds futurs
- Gère les dépendances entre les packages

Dans notre projet, les commandes comme `pnpm dev` ou `pnpm build` utilisent Turborepo en arrière-plan (via le préfixe `turbo run` dans le `package.json`).

Le fichier `turbo.json` à la racine du projet configure le comportement de Turborepo.

## Workflow de développement typique

1. **Cloner le dépôt**
   ```bash
   git clone [URL_DU_REPO]
   cd lebonplan
   ```

2. **Installer les dépendances**
   ```bash
   pnpm install
   ```

3. **Configurer les variables d'environnement**
   - Copiez les fichiers `.env.example` en `.env` dans chaque service que vous allez utiliser
   - Modifiez les valeurs selon votre environnement local

4. **Démarrer les services externes** (si nécessaire)
   ```bash
   # Démarrer les services externes avec Docker
   cd docker/external-services
   docker-compose up -d
   ```

5. **Configurer les bases de données**
   ```bash
   pnpm db:setup
   ```

6. **Démarrer les services en développement**
   ```bash
   # Démarrer tous les services
   pnpm dev
   
   # Ou démarrer un service spécifique
   pnpm dev:users
   ```

7. **Développer et tester**
   - Modifiez le code
   - Les services redémarreront automatiquement grâce à Turborepo
   - Exécutez `pnpm test` pour vérifier que tout fonctionne

## Dépannage

### Problèmes de dépendances

Si vous rencontrez des problèmes avec les dépendances:

```bash
# Nettoyer le cache de pnpm
pnpm store prune

# Supprimer node_modules et réinstaller
rm -rf node_modules
pnpm install
```

### Problèmes de build

```bash
# Nettoyer le cache de Turborepo
pnpm dlx turbo clean
```

## Liens vers la documentation

- [Documentation pnpm](https://pnpm.io/fr/)
- [Guide des workspaces pnpm](https://pnpm.io/fr/workspaces)
- [Documentation Turborepo](https://turbo.build/repo/docs)
- [Guide des filtres Turborepo](https://turbo.build/repo/docs/core-concepts/filtering) (utilisé dans les commandes comme `--filter=users-service`)
- [Documentation NestJS](https://docs.nestjs.com/) (framework utilisé par nos services)
- [Documentation Prisma](https://www.prisma.io/docs/) (ORM utilisé par plusieurs services)
