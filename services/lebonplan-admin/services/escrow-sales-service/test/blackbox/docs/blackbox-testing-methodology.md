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
│   ├── get-conversation-messages.feature
│   ├── get-my-conversations.feature
│   ├── send-message.feature
│   └── start-conversation.feature
├── step-definitions/   # Implémentation des steps (.ts)
│   ├── archive-conversation.steps.ts
│   ├── common.steps.ts              # Steps vraiment communs
│   ├── get-conversation.steps.ts
│   ├── get-conversation-messages.steps.ts
│   ├── get-my-conversations.steps.ts
│   ├── send-message.steps.ts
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
    When I start a new conversation with payload:
    """
    {
      "sellerId": "seller1",
      "initialMessage": "Hello seller!"
    }
    """
    Then the response status should be 201
    And the response should have field "conversationId"
```

### 3. Exécution et validation
- Une feature à la fois pour éviter la confusion
- `pnpm test:blackbox:scenario "nom du scénario"` pour debug
- Analyser les logs de divergence

### 4. Correction des écarts
- **Bug identifié** → Corriger le code
- **Intention erronée** → Ajuster les scénarios
- Toujours documenter la décision

## Architecture des Steps Sémantiques

### Principe Sémantique
Les step definitions utilisent des **noms sémantiques** plutôt que des patterns HTTP génériques pour améliorer la lisibilité et éviter les conflits.

#### ❌ Avant (générique)
```gherkin
When I POST to "/v1/conversations" with payload:
When I GET to "/v1/conversations"
When I PUT to "/v1/conversations/{id}/archive"
```

#### ✅ Après (sémantique)
```gherkin
When I start a new conversation with payload:
When I get my conversations list
When I archive the current conversation
```

### Organisation des Steps

#### common.steps.ts
Contient **uniquement** les steps réellement partagés par TOUTES les features :
- Authentication : `I am authenticated as a "{user}"`, `I ensure a "{user}" is authenticated`
- Setup : `I have started a conversation with seller "{seller}" with message "{message}"`
- Assertions : `response status should be {int}`, `response should have field "{field}"`
- Utils : `I have no authentication`

#### Feature-specific steps
Chaque feature possède ses propres steps sémantiques :
- **start-conversation.steps.ts** : `I start a new conversation with payload:`
- **get-my-conversations.steps.ts** : `I get my conversations list`, `I get my conversations list with parameters "{params}"`
- **get-conversation-messages.steps.ts** : `I get messages from current conversation`, `I get messages from conversation with ID "{id}"`
- **send-message.steps.ts** : `I POST to messages endpoint with {scenario} payload:`
- **archive-conversation.steps.ts** : `I archive the current conversation`, `I archive non-existent conversation with ID "{id}"`
- **get-conversation.steps.ts** : `I get details of current conversation`, `I get details of non-existent conversation with ID "{id}"`

### Avantages
1. **Élimination des ambiguïtés** : Chaque step a un nom unique et spécifique
2. **Lisibilité améliorée** : Le nom indique clairement l'intention métier
3. **Maintenabilité** : Séparation claire des responsabilités par domaine
4. **Transparence des payloads** : Les données restent visibles dans les features
5. **Évolutivité** : Ajout facile de nouvelles features sans conflit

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

### Bug #1: API Inconsistency (Migration incomplète)
**Symptôme** : POST `/v1/messages` accepte `negotiationId` au lieu de `conversationId`
**Cause** : Migration de negotiation vers conversation non terminée dans l'API messages
**Fix** : 
- Corriger `SendMessageRequest.ts` : `negotiationId` → `conversationId`
- Simplifier la logique dans `send-conversation-message.usecase.ts`
- Mettre à jour la documentation Swagger du controller

### Bug #2: Mapping Repository
**Symptôme** : `"Message content cannot be empty"` avec message valide
**Cause** : `mapToDomain` lisait `messageData.message` au lieu de `messageData.content`
**Fix** : Corriger le mapping dans `prisma-message.repository.ts`

### Bug #3: Gestion d'erreur métier
**Symptôme** : Same user retourne 500 au lieu de 409
**Cause** : `DomainError` lancée dans constructor → pas catchée correctement
**Fix** : Déplacer validation vers UseCase pour proper error handling

### Bug #4: Steps Ambigus (Cucumber)
**Symptôme** : `AmbiguousStepDefinitionError` lors de l'exécution des tests
**Cause** : Steps génériques dupliqués (`I POST to`, `I GET to`) dans plusieurs fichiers
**Fix** : Migration vers des steps sémantiques spécifiques par domaine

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

## Couverture Actuelle

### Features Implémentées ✅
- **start-conversation** : Démarrage de conversations (6 scénarios)
- **send-message** : Envoi de messages (6 scénarios)  
- **get-my-conversations** : Liste des conversations (6 scénarios)
- **get-conversation** : Détails d'une conversation (3 scénarios)
- **get-conversation-messages** : Messages d'une conversation (8 scénarios)
- **archive-conversation** : Archivage de conversations (8 scénarios)

**Total** : 37 scénarios, tous optimisés avec steps sémantiques

### Endpoints Couverts
- `POST /v1/conversations` - Création conversation
- `POST /v1/messages` - Envoi message  
- `GET /v1/conversations` - Liste conversations
- `GET /v1/conversations/{id}` - Détails conversation
- `GET /v1/messages/conversation/{id}` - Messages conversation
- `PUT /v1/conversations/{id}/archive` - Archivage conversation

### Cas de Test
- ✅ Cas nominaux (happy path)
- ✅ Validation des payloads (required fields, empty values)
- ✅ Gestion des erreurs (401, 403, 404, 409)
- ✅ Cas d'autorisation (same user, other user conversations)  
- ✅ Pagination et paramètres de requête
- ✅ Gestion de l'archivage (partial/complete)

## Best Practices

1. **Une feature à la fois** - éviter la confusion
2. **Analyser les logs** - comprendre les divergences
3. **Documenter les décisions** - intention vs implémentation  
4. **Tester les cas limites** - validation, erreurs, edge cases
5. **Maintenir le cache d'auth** - utilisateurs test cohérents
6. **Steps sémantiques** - noms explicites plutôt que patterns HTTP génériques
7. **Common steps** - partager uniquement les steps vraiment réutilisés

---

*Cette méthodologie garantit que chaque fonctionnalité respecte son intention métier avant livraison.*