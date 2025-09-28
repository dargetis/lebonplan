# Stratégie de Tests E2E - Payments Service

## 🎯 **Objectif & Philosophy**

Cette stratégie suit les patterns matures établis dans `logistics-service` pour garantir :
- **Réduction du code de test par 3x** grâce aux patterns DataTable
- **Maintenance centralisée** avec des steps universels  
- **Tests prédictibles** avec un système de nommage cohérent
- **Architecture scalable** pour tous les futurs endpoints

## 📐 **Architecture & Structure**

### Structure des répertoires
```
test/blackbox/
├── features/
│   ├── webhook/                    # Par contrôleur
│   │   ├── capture-webhook.feature        # Par endpoint/action
│   │   ├── validate-signature.feature
│   │   └── retrieve-webhook.feature
│   ├── service-status/
│   │   └── health-check.feature
│   └── payment/                   # Future features
│       ├── create-payment.feature
│       └── process-payment.feature
├── step-definitions/
│   ├── common.steps.ts             # Steps universels (80% des cas)
│   └── {module}/                   # Steps spécifiques si nécessaire
│       └── {module}.steps.ts
├── hooks/                          # Hooks modulaires par tag
│   ├── webhook-capture.hooks.ts
│   └── service-status.hooks.ts
├── support/
│   ├── CustomPaymentWorld.js       # Context spécialisé payments
│   └── testDataHelper.js          # Seeding & cleanup utilities
└── README.md                      # Ce document
```

## 🔄 **Pattern Universel : DataTable 4-Colonnes**

### Requêtes API (Pattern Principal)
```gherkin
When I send a POST request to "/webhooks/ynote/mtn/payment" with data:
  | field        | value                | data_type | description          |
  | event_type   | payment_completed    | string    | Type d'événement     |
  | payment_id   | {{testPaymentId}}    | string    | ID dynamique         |
  | amount       | 5000                 | number    | Montant en centimes  |
  | signature    | VALID                | string    | Signature valide     |
```

### Vérifications de réponse (Pattern Principal)
```gherkin
Then the response should contain the following "webhook capture" properties:
  | field     | value                         | match_type | data_type |
  | webhookId | {{generatedWebhookId}}        | exists     | string    |
  | message   | Webhook captured successfully | exact      | string    |
  | isValid   | true                         | exact      | boolean   |
```

## 🏷️ **Système de Nommage Prédictible**

### Conventions strictes
- **Features**: `{action}-{resource}.feature` (ex: `capture-webhook.feature`)
- **Tags**: `@{module}-{action}` (ex: `@webhook-capture`, `@service-status`)
- **Hooks**: `{tag-name}.hooks.ts` (ex: `webhook-capture.hooks.ts`)
- **Steps spécialisés**: `{module}.steps.ts`

### Exemples concrets
```gherkin
@webhook-capture
Feature: Capture de webhooks de paiement
  En tant que service de paiement
  Je veux capturer les webhooks des providers Y-Note
  Afin de traiter les mises à jour de paiement de manière fiable

@service-status  
Feature: Statut des services de paiement
  En tant qu'opérateur système
  Je veux vérifier le statut des providers de paiement
  Afin de monitorer la disponibilité des services
```

## ⚙️ **CustomPaymentWorld - Context Spécialisé**

### Fonctionnalités clés
```javascript
class CustomPaymentWorld {
  constructor() {
    this.request = supertest(process.env.PAYMENTS_SERVICE_BASE_URL || 'http://localhost:3003');
    this.testData = {};           // Variables dynamiques {{variableName}}
    this.webhookPayload = null;   // Contexte webhook
    this.webhookSignature = null; // Signature générée
  }

  // Résolution de variables {{testPaymentId}} → PAY_1635789012345
  resolveDynamicVariables(value) {
    return value.replace(/\{\{([^}]+)\}\}/g, (match, variableName) => {
      return this.testData[variableName] || match;
    });
  }

  // Génération signature HMAC valide
  generateValidSignature(payload, secret) {
    return createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');
  }
}
```

## 🛡️ **Hooks Modulaires par Feature**

### Pattern de hook spécialisé
```typescript
// webhook-capture.hooks.ts
import { Before, After } from '@cucumber/cucumber';

Before({ tags: '@webhook-capture' }, async function () {
  // Seeding spécifique aux tests webhook
  await seedWebhookTestData();
  
  // Variables dynamiques pour résolution
  this.testData = {
    testPaymentId: 'PAY_' + Date.now(),
    validSecret: process.env.YNOTE_MTN_CUSTOMER_SECRET || 'test-secret',
    invalidSecret: 'invalid-signature-12345'
  };
});

After({ tags: '@webhook-capture' }, async function () {
  // Cleanup spécifique après tests webhook
  await cleanupWebhookTestData();
});
```

## 📊 **Réduction du Code : Pattern Scenario Outline**

### Ancien style (verbeux, répétitif)
```gherkin
# 4 scénarios séparés = 120 lignes
Scenario: Capture MTN webhook successfully...
Scenario: Capture Orange webhook successfully...  
Scenario: Capture generic webhook successfully...
Scenario: Invalid signature webhook fails...
```

### Nouveau style (concis, paramétré)
```gherkin
# 1 scénario outline = 40 lignes (-67%)
Scenario Outline: Capture webhook <provider> avec résultat <result>
  When I send a POST request to "/webhooks/ynote/<provider>/payment" with data:
    | field      | value           | data_type | description      |
    | event_type | payment_completed | string    | Type événement   |
    | payment_id | <paymentId>     | string    | ID de paiement   |
    | signature  | <signatureType> | string    | Type signature   |
  Then the response status should be <statusCode>
  
Examples:
  | provider | paymentId      | signatureType | statusCode | result  |
  | mtn      | MTN_PAY_12345  | VALID        | 200        | success |
  | orange   | OM_PAY_12345   | VALID        | 200        | success |
  | mtn      | MTN_PAY_67890  | INVALID      | 400        | failure |
```

## 🎲 **Match Types Supportés**

### Types de validation automatique
```typescript
// Dans common.steps.ts
const SUPPORTED_MATCH_TYPES = {
  'exact': (actual, expected) => expect(actual).to.equal(expected),
  'includes': (actual, expected) => expect(actual.toString()).to.include(expected),
  'starts_with': (actual, expected) => expect(actual.toString()).to.match(new RegExp(`^${expected}`)),
  'ends_with': (actual, expected) => expect(actual.toString()).to.match(new RegExp(`${expected}$`)),
  'greater_than': (actual, expected) => expect(Number(actual)).to.be.above(Number(expected)),
  'less_than': (actual, expected) => expect(Number(actual)).to.be.below(Number(expected)),
  'exists': (actual) => expect(actual).to.exist,
  'is_null': (actual) => expect(actual).to.be.null,
  'regex': (actual, pattern) => expect(actual.toString()).to.match(new RegExp(pattern)),
  'uuid': (actual) => expect(actual).to.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
};
```

## 🚀 **Workflow de Développement**

### Ajout d'un nouveau endpoint
1. **Feature**: Créer `{action}-{resource}.feature` avec tag `@{module}-{action}`
2. **Hook**: Créer `{tag-name}.hooks.ts` si données spécifiques requises
3. **Steps**: Utiliser `common.steps.ts` (90% des cas) ou créer steps spécialisés
4. **Test**: Utiliser patterns DataTable pour couverture complète

### Exemple concret - Nouvel endpoint `/payments/create`
```gherkin
@payment-creation
Feature: Création de demandes de paiement
  
Scenario: Création réussie paiement Orange Money
  When I send a POST request to "/payments/create" with data:
    | field        | value           | data_type | description           |
    | phone        | 691234567       | string    | Numéro Orange Money   |
    | amount       | 1000            | number    | Montant en centimes   |
    | description  | Test payment    | string    | Description paiement  |
  Then the response status should be 201
  And the response should contain the following "payment creation" properties:
    | field      | value                    | match_type | data_type |
    | paymentId  | {{generatedPaymentId}}   | exists     | string    |
    | paymentUrl | https://ynote.africa     | starts_with| string    |
    | status     | pending                  | exact      | string    |
```

## 🔧 **Configuration & Environment**

### Variables d'environnement requises
```bash
# payments-service/.env.test
PAYMENTS_SERVICE_BASE_URL=http://localhost:3003
YNOTE_MTN_CUSTOMER_SECRET=your-mtn-secret
YNOTE_ORANGE_CUSTOMER_SECRET=your-orange-secret
DATABASE_URL_TEST=postgresql://test_user:test_pass@localhost:5432/payments_test
```

### Scripts package.json
```json
{
  "scripts": {
    "test:e2e": "cucumber-js test/blackbox/features --require-module ts-node/register --require test/blackbox/step-definitions/**/*.ts",
    "test:e2e:webhook": "cucumber-js test/blackbox/features/webhook --tags '@webhook-*'",
    "test:e2e:service-status": "cucumber-js test/blackbox/features/service-status --tags '@service-status'"
  }
}
```

## 📈 **Métriques de Réussite**

### Objectifs quantifiables
- **Code reduction**: -67% lignes dans features, -75% lignes dans steps
- **Maintenance**: 80% modifications centralisées dans common.steps.ts
- **Lisibilité**: Tests business-readable en français avec contexte métier
- **Scalabilité**: Nouveau endpoint = +10 lignes (vs +50 lignes ancien style)

### Indicateurs qualité
- **0 duplication** de steps entre modules
- **Variables dynamiques** pour tous les tests
- **Cleanup automatique** avec hooks modulaires  
- **Patterns cohérents** pour tous les endpoints

---

*Cette stratégie garantit une architecture de test robuste, maintenable et scalable pour le microservice payments, en s'appuyant sur les patterns éprouvés de logistics-service.*