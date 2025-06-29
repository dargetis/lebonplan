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

## Architecture

```
test/blackbox/
├── features/           # Scénarios Gherkin (.feature)
├── step-definitions/   # Implémentation des steps (.ts)
├── support/           # Helpers et configuration
│   ├── CustomUserWorld.js      # Auth universelle + cache
│   ├── tokenCacheHelper.js     # Gestion cache tokens
│   └── userCache.json          # Config utilisateurs test
└── docs/              # Documentation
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
    Given I ensure a "seller" is authenticated for testing
  
  Scenario: [Cas nominal]
    Given I am authenticated as a "buyer"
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
# Par profil (premier user du cache)
Given I am authenticated as a "buyer"

# Par email spécifique  
Given I am authenticated as a "buyer" with email "buyer1@lebonplan.cm"

# Setup automatique d'autres profils
Given I ensure a "seller" is authenticated for testing
```

### Données dynamiques
```gherkin
# Dans les payloads JSON
{
  "sellerId": "other_seller",    # → ID du seller en cache
  "buyerId": "my_user_id"        # → ID de l'user connecté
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

# Un scénario spécifique (debug)
pnpm test:blackbox:scenario "nom du scénario"

# Mode watch
pnpm test:blackbox:watch
```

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