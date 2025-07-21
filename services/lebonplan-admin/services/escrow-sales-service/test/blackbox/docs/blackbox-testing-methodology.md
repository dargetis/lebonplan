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
├── features/           # Scénarios Gherkin (.feature) - UNE feature par endpoint
│   ├── conversation/
│   │   ├── archive-conversation.feature     # PUT /v1/conversations/:id/archive
│   │   ├── get-conversation.feature         # GET /v1/conversations/:id
│   │   ├── get-conversation-messages.feature # GET /v1/messages/conversation/:id
│   │   ├── get-my-conversations.feature     # GET /v1/conversations
│   │   ├── send-message.feature             # POST /v1/messages
│   │   └── start-conversation.feature       # POST /v1/conversations
│   ├── cart/
│   │   ├── add-to-cart.feature        # POST /v1/carts/items
│   │   ├── get-my-cart.feature        # GET /v1/carts/my
│   │   ├── clear-cart.feature         # POST /v1/carts/clear
│   │   └── remove-cart-item.feature   # DELETE /v1/carts/items
│   └── order/
│       ├── create-order-from-cart.feature  # POST /v1/orders/from-cart
│       ├── get-my-orders.feature           # GET /v1/orders
│       ├── get-order.feature               # GET /v1/orders/:id
│       └── start-payment.feature           # POST /v1/orders/:id/start-payment
├── step-definitions/   # Implémentation des steps (.ts) - une par feature
│   ├── conversation/
│   │   ├── archive-conversation.steps.ts
│   │   ├── get-conversation.steps.ts
│   │   ├── get-conversation-messages.steps.ts
│   │   ├── get-my-conversations.steps.ts
│   │   ├── send-message.steps.ts
│   │   └── start-conversation.steps.ts
│   ├── cart/
│   │   ├── add-to-cart.steps.ts
│   │   ├── get-my-cart.steps.ts
│   │   ├── clear-cart.steps.ts
│   │   └── remove-cart-item.steps.ts
│   ├── order/
│   │   ├── create-order-from-cart.steps.ts
│   │   ├── get-my-orders.steps.ts
│   │   ├── get-order.steps.ts
│   │   └── start-payment.steps.ts
│   └── common.steps.ts              # Steps vraiment communs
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
# Tests par tag de la feature en cours (RECOMMANDÉ)
npx cucumber-js --config test/blackbox/cucumber.config.js --tags @sales > /dev/null 2>&1; node test/blackbox/extract-errors.js

# Une feature spécifique avec extraction d'erreurs
npx cucumber-js "test/blackbox/features/order/get-my-sales.feature" --config test/blackbox/cucumber.config.js > /dev/null 2>&1; node test/blackbox/extract-errors.js

# ❌ JAMAIS lancer tous les tests (surcharge le contexte)
npx cucumber-js --config test/blackbox/cucumber.config.js  # INTERDIT

# ❌ JAMAIS lancer sans extraction d'erreurs (surcharge le contexte)
npx cucumber-js --tags @sales --config test/blackbox/cucumber.config.js  # INTERDIT
```

### Principe : Tester Uniquement la Feature en Cours
Quand on travaille sur une feature, on teste **UNIQUEMENT** les tags de cette feature :
- `@sales` pour la feature get-my-sales
- `@cart` pour les features cart  
- `@negotiation` pour les features negotiation
- etc.

Cela évite la surcharge du contexte et focus sur la feature développée.

## Gestion du Serveur de Développement

### Principe de Redémarrage
Quand des modifications sont apportées au dossier `src/`, le serveur de développement redémarre automatiquement. Les tests ne doivent JAMAIS être lancés pendant ou immédiatement après une modification.

### Workflow de Test Post-Modification
```bash
# 1. Modifier le code dans src/
# 2. Vérifier que le serveur est prêt
curl http://localhost:3004/ # Doit retourner 404, pas timeout
# 3. Lancer les tests avec extraction d'erreurs
npx cucumber-js --tags @sales > /dev/null 2>&1; node test/blackbox/extract-errors.js
```

### Alternatives Recommandées
1. **Vérification automatique** : Tester l'endpoint `/` qui doit retourner 404
2. **Demande explicite** : Demander à l'utilisateur si le serveur a redémarré
3. **Délégation** : Laisser l'utilisateur lancer les tests et retourner le résultat

### Règles de Redémarrage
```typescript
// Modifications nécessitant un redémarrage :
- Use cases (src/application/)
- Entités (src/domain/) 
- Services (src/infrastructure/)
- Controllers (src/infrastructure/controllers/)
- Repositories (src/infrastructure/repositories/)

// Modifications NE nécessitant PAS de redémarrage :
- Tests (test/blackbox/)
- Documentation (docs/)
- Configuration (package.json, tsconfig.json)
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

1. **Une feature par endpoint** - Règle stricte : chaque feature file correspond à UN seul endpoint de controller
2. **Edge cases dans la même feature** - Ajouter les cas complexes (@edge-case) dans la feature de l'endpoint concerné
3. **Une feature à la fois** - éviter la confusion
4. **Analyser les logs** - comprendre les divergences
5. **Documenter les décisions** - intention vs implémentation  
6. **Tester les cas limites** - validation, erreurs, edge cases
7. **Maintenir le cache d'auth** - utilisateurs test cohérents
8. **Steps sémantiques** - noms explicites plutôt que patterns HTTP génériques
9. **Common steps** - partager uniquement les steps vraiment réutilisés
10. **E2E avec endpoints existants** - Utiliser les vraies features comme prérequis, pas Prisma directement

## Principe E2E : Composer avec les Features Existantes

### ❌ Anti-pattern : Création directe en base
```typescript
// INCORRECT - Bypasse la logique métier
await this.prisma.order.create({
    data: { /* ordre créé directement */ }
});
```

### ✅ Pattern correct : Utiliser les endpoints existants
```gherkin
# CORRECT - Utilise le workflow métier réel
Given I am authenticated as a "buyer1"
And I have added item "announce_123" to my cart with quantity 2
And I have created an order from my cart
And the order payment has been confirmed
When I get my sales list as "seller1"
```

### Avantages de l'approche E2E
1. **Cohérence métier** : Respecte les règles de validation et workflow réels
2. **Détection de régressions** : Les changements d'API cassent les tests automatiquement  
3. **Documentation vivante** : Les scénarios reflètent l'usage réel de l'application
4. **Fiabilité** : Teste le comportement complet, pas juste la couche d'accès aux données

### Construction de Steps E2E
```gherkin
# Setup utilisant des features existantes
Given I have started a conversation with seller "seller1" with message "Hello"
Given I have added item "announce_123" to my cart
Given I have created an order from my cart with payment confirmed

# Au lieu de créations directes
Given I have a paid order in database  # ❌ Anti-pattern
```

### Règle Fondamentale : Une Feature = Un Endpoint

**❌ Incorrect** : Créer `order-edge-cases.feature` séparée
**✅ Correct** : Ajouter les edge cases dans `create-order-from-cart.feature` avec tag `@edge-case`

**Justification** :
- Maintient la cohérence organisationnelle
- Évite la duplication des steps
- Facilite la localisation des tests par endpoint
- Simplifie la maintenance

---

*Cette méthodologie garantit que chaque fonctionnalité respecte son intention métier avant livraison.*