# Méthodologie de Test Blackbox - Escrow Sales Service

## Philosophie

Les tests blackbox capturent **l'intention métier** d'une fonctionnalité, pas son implémentation actuelle. Ils valident que le code respecte cette intention après exécution.

### Objectifs
- ✅ Simuler l'environnement réel plus rapidement que les tests manuels
- ✅ Accélérer la validation des fonctionnalités 
- ✅ Livrer les features en toute confiance
- ✅ Détecter les écarts entre intention et implémentation

### Principe clé
**L'intention prime sur l'implémentation actuelle**. Si divergence → corriger le code pour respecter l'intention (ou ajuster l'intention si justifié).

## Stack Technique

- **Cucumber.js** + **Gherkin** : BDD et scénarios lisibles
- **Supertest** : Requêtes HTTP + assertions natives  
- **Chai** : Assertions complémentaires (propriétés d'objets)
- **Authentication universelle** : Cache des tokens avec TTL
- **TypeScript** : Step definitions et hooks en TypeScript
- **Prisma** : Accès direct à la base de données pour setup/cleanup

## Architecture

```
test/blackbox/
├── features/           # Scénarios Gherkin (.feature)
│   ├── archive-conversation.feature
│   ├── get-conversation.feature  
│   ├── get-my-conversations.feature
│   └── start-conversation.feature
├── step-definitions/   # Implémentation des steps (.ts)
│   ├── archive-conversation.steps.ts
│   ├── common-conversation.steps.ts
│   ├── get-conversation.steps.ts
│   ├── get-my-conversations.steps.ts
│   └── start-conversation.steps.ts
├── support/           # Helpers et configuration
│   ├── CustomUserWorld.js      # Auth universelle + cache
│   ├── hooks.ts                # Database setup/cleanup avec Prisma
│   ├── tokenCacheHelper.js     # Gestion cache tokens
│   └── userCache.json          # Config utilisateurs test
├── reports/           # Rapports générés
│   ├── cucumber-report.html
│   └── cucumber-report.json
└── docs/              # Documentation
    └── blackbox-testing-methodology.md
```

## Processus de Développement

### 1. Analyse de l'intention
- Lire controller + use cases + entités
- Comprendre les règles métier réelles
- Identifier les cas limites

### 2. Écriture des scénarios
```gherkin
Feature: [Intention métier]
  
  Background:
    Given I ensure a "seller1" is authenticated for testing
  
  Scenario: [Cas nominal]
    Given I am authenticated as a "buyer1"
    When I POST to "/endpoint" with payload:
    """
    {
      "field": "value"
    }
    """
    Then the response status should be 201
    And the response should have field "result"
```

### 3. Exécution et validation
- Une feature à la fois pour éviter la confusion
- `pnpm test:blackbox:scenario "nom du scénario"` pour debug
- Analyser les logs de divergence

### 4. Correction des écarts
- **Bug identifié** → Corriger le code
- **Intention erronée** → Ajuster les scénarios
- Toujours documenter la décision

## Conventions

### Authentication
```gherkin
# Par clé utilisateur (recommandé)
Given I am authenticated as a "buyer1"    # → buyer1@lebonplan.cm
Given I am authenticated as a "seller2"   # → seller2@lebonplan.cm

# Par email spécifique  
Given I am authenticated as a "buyer" with email "buyer1@lebonplan.cm"

# Setup automatique d'autres profils
Given I ensure a "seller1" is authenticated for testing
```

### Système de clés utilisateur
Le cache utilisateur supporte un système de clés intelligentes :
- **Format clé** : `buyer1`, `seller2`, etc. → automatiquement converti en `buyer1@lebonplan.cm`
- **Format email** : `buyer1@lebonplan.cm` → utilisé directement
- **Cache structure** : profiles (`buyer`, `seller`, `admin`) avec arrays d'utilisateurs

### Données dynamiques
```gherkin
# Dans les payloads JSON
{
  "sellerId": "seller1",         # → ID du seller1 depuis le cache
  "buyerId": "my_user_id"        # → ID de l'user connecté actuellement
}
```

### Assertions
- **Supertest** : Status codes, headers
- **Chai** : Propriétés d'objets, validations complexes

## Exemples de Bugs Détectés

### Bug #1: Mapping Repository
**Symptôme** : `"Message content cannot be empty"` avec message valide
**Cause** : `mapToDomain` lisait `messageData.message` au lieu de `messageData.content`
**Fix** : Corriger le mapping dans `prisma-message.repository.ts`

### Bug #2: Gestion d'erreur métier
**Symptôme** : Same user retourne 500 au lieu de 409
**Cause** : `DomainError` lancée dans constructor → pas catchée correctement
**Fix** : Déplacer validation vers UseCase pour proper error handling

## Commands Utiles

```bash
# Tous les tests blackbox
pnpm test:blackbox

# Une feature spécifique
pnpm test:blackbox:feature "nom-de-la-feature"

# Un scénario spécifique (debug)
pnpm test:blackbox:scenario "nom du scénario"
```

## Hooks et Cleanup

Le système utilise des hooks Cucumber pour maintenir un état propre :

### Tags de cleanup
- `@conversation` : Cleanup des conversations avant test
- `@archive` : Cleanup spécifique pour tests d'archivage
- `@critical` : Cleanup complet pour tests critiques
- `@integration` : Cleanup de toutes les entités (négociations, commandes, escrows)

### Hooks implémentés
- `BeforeAll` : Connection à la base de données SQLite de test
- `Before` : Cleanup conditionnel basé sur les tags
- `After` : Debug des échecs de scénarios
- `AfterAll` : Fermeture de la connexion base de données

## Configuration Environnement

```bash
# Variables d'environnement
API_BASE_URL=http://localhost:3004    # Service à tester
AUTH_BASE_URL=http://localhost:3001   # Service d'auth

# Cache utilisateurs
test/blackbox/support/userCache.json
```

## Best Practices

1. **Une feature à la fois** - éviter la confusion
2. **Analyser les logs** - comprendre les divergences
3. **Documenter les décisions** - intention vs implémentation  
4. **Tester les cas limites** - validation, erreurs, edge cases
5. **Maintenir le cache d'auth** - utilisateurs test cohérents

---

*Cette méthodologie garantit que chaque fonctionnalité respecte son intention métier avant livraison.*