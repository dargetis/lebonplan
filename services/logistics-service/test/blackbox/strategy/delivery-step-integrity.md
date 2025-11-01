# Delivery Step Integrity & Business Logic Strategy

## 🎯 Issues critiques identifiés (add-step.feature)
1. **Handler/Recipient**: Utilise userId au lieu des données requête
2. **Admin**: Devient acteur physique au lieu d'observateur bypass
3. **LinkedList**: Protection étapes immuables mal implémentée
4. **Business Rules**: RELAY_POINT→RELAY_POINT autorisé (transport impossible)

## 📋 Règles métier clarifiées

### 1. Règles d'insertion de nouvelles steps
- ❌ **Insertion AVANT états finaux**: Interdit d'insérer avant FAILED/SKIPPED/COMPLETED
- ✅ **Insertion APRÈS états finaux**: Autorisé si pas d'états finaux après dans la chaîne
- ❌ **Livraison terminée**: Aucune insertion si ∃ step.recipientType=BUYER ET step.status=COMPLETED

### 2. Règles de modification de steps existantes
- ✅ **Modification autorisée**: Steps avec status=PENDING ou ACTIVE
- ❌ **Modification interdite**: Steps avec status=COMPLETED/FAILED/SKIPPED (états finaux immuables)

### 3. Exemples d'application
```
✅ A:COMPLETED → INSERT → B:PENDING (B n'est pas final)
❌ A:COMPLETED → INSERT → B:COMPLETED (B est final, zone figée)
❌ INSERT BEFORE → A:FAILED (insertion avant état final)
✅ UPDATE step WHERE status='PENDING'
❌ UPDATE step WHERE status='COMPLETED' (état final immuable)
```

## 📋 Modifications principales

### AddStepDto modifications
- `handlerType/handlerId`: Optionnel pour TRANSPORTER/RELAY_POINT, requis pour admin
- `recipientType/recipientId`: Toujours requis (impossible à déduire)
- Auto-assignment: Handler omis → userId devient transporterId/relayPointId

### DeliveryController.addStep() 
- Handler résolution: Données requête > auto-assignment > erreur
- Admin logic: Doit fournir handler+recipient explicitement (pas acteur physique)
- Validation métier: RELAY_POINT→RELAY_POINT interdit

### StepManagementService.insertStepBetween()
- Protection immutabilité: Validation selon nouvelles règles d'insertion
- Vérification livraison terminée (buyer COMPLETED)
- Messages métier explicites selon le type de violation

## 🧪 Scénarios add-step.feature mis à jour
```gherkin
Scenario: Auto-assignment handler transporteur (handler omis)
Scenario: Admin fournit handler+recipient explicitement  
Scenario: Insertion autorisée après étape completed (avec étape pending après)
Scenario: Refus insertion avant état final (FAILED/SKIPPED/COMPLETED)
Scenario: Refus insertion si livraison terminée (buyer COMPLETED)
Scenario: Refus RELAY_POINT vers RELAY_POINT transport
Scenario: Messages erreur explicites selon type de violation
```

## 🔄 Impact autres endpoints  
- **PUT /deliveries/:id/steps/:stepId**: Validation status PENDING/ACTIVE avant modification
- **DELETE /deliveries/:id/steps/:stepId**: Validation status PENDING/ACTIVE avant suppression
- **POST /packages/:trackingCode/scan**: Vérification états finaux lors du scan

## ⚠️ Messages métier par type de violation
```typescript
// Insertion avant état final
"Impossible d'insérer avant une étape terminée (COMPLETED/FAILED/SKIPPED)"

// Insertion avec états finaux après
"Impossible d'insérer car la chaîne contient des étapes terminées après ce point"

// Livraison terminée
"Aucune modification possible : livraison terminée (colis remis à l'acheteur)"

// Modification étape finale
"Impossible de modifier une étape terminée (COMPLETED/FAILED/SKIPPED)"
```

## 🎯 Priorité implémentation
1. StepManagementService: Nouvelles règles d'insertion et modification
2. Messages métier explicites par violation
3. DTO + handler/recipient logic (breaking changes)
4. Tests add-step.feature avec scénarios cohérents