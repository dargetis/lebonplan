# Analyse Endpoint POST /packages/scan - Divergence Flow Métier

## ❌ PROBLÈME IDENTIFIÉ

L'implémentation actuelle de l'endpoint scan **diverge du flow métier** décrit dans la strategy.

## Flow Métier Attendu (strategy.md)
1. Vendeur dépose le colis au point relais
2. **Représentant du point relais** scanne pour confirmer la réception
3. Transporteur prend le colis et scanne pour confirmer
4. Acheteur scanne pour récupérer

## Implémentation Actuelle
- Validation: `recipientType` doit scanner (✅ correct)
- **Mais les étapes sont mal configurées dans les tests**

## Modèle de Données
- `handlerType`/`handlerId` = Celui qui fait l'action
- `recipientType`/`recipientId` = Celui qui reçoit et DOIT scanner

## Problème dans nos Tests
Étape "Dépôt vendeur → point relais":
- `handlerType: 'SELLER'` (vendeur fait l'action) ✅
- `recipientType: 'RELAY_POINT'` (point relais reçoit) ✅
- **Test utilise seller1 pour scanner ❌**
- **Doit utiliser relay_point_representative1 ✅**

## Action Requise
Corriger les tests pour respecter le flow: les RECIPIENTS scannent pour confirmer réception.