# Modèles Mentaux pour Tests Blackbox Autonomes

## Philosophie des Modèles Mentaux

Les modèles mentaux sont des patterns de réflexion systématiques qui guident l'analyse et la résolution de problèmes lors des tests blackbox. Ils complètent la méthodologie en fournissant des frameworks de pensée pour l'exécution autonome.

## 1. Modèle de Cohérence Systémique

### Principe
Avant de modifier une structure de données, analyser l'impact sur l'ensemble du système.

### Questions Clés
- **Cascade d'Impact** : Quels autres endpoints utilisent cette structure ?
- **DTOs Partagés** : Y a-t-il des interfaces communes qui seraient cassées ?
- **Tests Existants** : D'autres tests comptent-ils sur cette structure ?
- **Contrats API** : Cette modification casse-t-elle des contrats existants ?

### Application Pratique
```
❌ Modifier directement la structure sans vérifier l'impact
✅ Grep les propriétés concernées dans tout le codebase
✅ Analyser les DTOs et interfaces liées
✅ Vérifier les tests existants qui pourraient être cassés
```

## 2. Modèle Fail-Fast avec Analyse d'Erreur

### Principe
Utiliser `--fail-fast` pour arrêter au premier échec et analyser la cause racine immédiatement.

### Pattern de Diagnostic
1. **Lecture des Logs** : Identifier le type d'erreur (404, 400, 500, DomainError)
2. **Remontée de la Stack** : Suivre l'erreur depuis le controller jusqu'à l'entité
3. **Validation des Données** : Vérifier les structures attendues vs réelles
4. **Dependency Injection** : S'assurer que tous les services sont injectés

### Erreurs Courantes et Diagnostics
- **404 Not Found** → Endpoint manquant ou URL incorrecte
- **400 Bad Request** → Validation échouée ou données malformées
- **500 Internal Server Error** → Exception non gérée (souvent DomainError)
- **DomainError** → Violation des règles métier dans l'entité

## 3. Modèle de Cohérence des Données

### Principe
S'assurer que les structures de données correspondent entre tests et implémentation.

### Patterns de Vérification
```typescript
// ❌ Assumer la structure sans vérifier
expect(response.body).to.have.property('announceInfo');

// ✅ Vérifier la structure réelle dans les logs
console.log('📄 Response body:', JSON.stringify(response.body, null, 2));
```

### Stratégie de Résolution
1. **Analyser la Réponse Réelle** : Examiner la structure exacte retournée
2. **Identifier la Divergence** : Comparer intention vs implémentation
3. **Choisir la Correction** : Modifier le test ou l'implémentation selon l'intention métier
4. **Vérifier l'Impact** : S'assurer que la correction n'affecte pas d'autres fonctionnalités

## 4. Modèle de Résolution des Dépendances

### Principe
Diagnostiquer les erreurs de dépendances manquantes ou mal configurées.

### Patterns de Diagnostic
```typescript
// Erreur typique : Repository ou service manquant
Error: Cannot resolve dependency CONVERSATION_REPOSITORY

// Solution : Vérifier les imports et injections
import { CONVERSATION_REPOSITORY } from '../../../common/injection-tokens';
@Inject(CONVERSATION_REPOSITORY) private readonly conversationRepository
```

### Checklist de Vérification
- [ ] Tous les tokens d'injection sont importés
- [ ] Les constructeurs incluent tous les services nécessaires
- [ ] Les interfaces correspondent aux implémentations
- [ ] Le module configure correctement les providers

## 5. Modèle de Gestion des Données de Test

### Principe
Analyser et maintenir la cohérence des données mockées avec les besoins des tests.

### Patterns de Mock Service
```typescript
// ❌ Logique aléatoire qui peut échouer
const hash = this.simpleHash(announceId);
return (hash % 10) !== 0; // 10% chance d'être indisponible

// ✅ Logique déterministe pour les tests
if (announceId.includes('_announce_') || announceId.startsWith('seller')) {
    return true; // Toujours disponible pour les tests
}
```

### Stratégie de Fiabilité
1. **Patterns Déterministes** : Utiliser des règles fixes pour les données de test
2. **Fallback Patterns** : Avoir des comportements par défaut prévisibles
3. **Éviter l'Aléatoire** : Minimiser les éléments non-déterministes
4. **Cache Cohérent** : Maintenir la cohérence des données entre requêtes

## 6. Modèle de Refactoring d'Entité

### Principe
Identifier et résoudre les problèmes causés par l'évolution des entités domaine.

### Patterns de Diagnostic
```typescript
// Erreur typique : Accès à propriété refactorisée
get buyerId(): never {
    throw new DomainError('Use conversation.buyerId instead');
}

// Solution : Adapter l'usage
// ❌ negotiation.buyerId
// ✅ conversation.buyerId avec récupération de la conversation
```

### Stratégie de Résolution
1. **Identifier la Cause** : Comprendre la logique du refactoring
2. **Adapter le Use Case** : Modifier pour utiliser la nouvelle structure
3. **Maintenir la Cohérence** : S'assurer que tous les use cases sont alignés
4. **Valider les Contrats** : Vérifier que les contrats externes restent valides

## 7. Modèle de Validation des Contraintes

### Principe
Aligner les tests avec les contraintes métier réelles de l'application.

### Patterns de Validation
```typescript
// Identifier les limites réelles
if (this.proposedPrice > 999999999) {
    throw new DomainError('Proposed price exceeds maximum allowed');
}

// Adapter les tests
// ❌ "proposedPrice": 99999999900 (dépasse la limite)
// ✅ "proposedPrice": 999999999 (respecte la limite)
```

### Stratégie d'Alignement
1. **Identifier les Contraintes** : Examiner les validations dans les entités
2. **Adapter les Données** : Modifier les tests pour respecter les contraintes
3. **Maintenir la Couverture** : Tester les cas limites valides
4. **Documenter les Limites** : Clarifier les contraintes métier

## 8. Modèle de Progression Incrémentale

### Principe
Mesurer et célébrer les progrès pour maintenir la motivation et la direction.

### Métriques de Progression
```
Départ : 0/31 tests passent (0%)
Étape 1 : 6/31 tests passent (19%)
Étape 2 : 13/31 tests passent (42%)
Étape 3 : 21/31 tests passent (68%)
Final : 30/31 tests passent (97%)
```

### Stratégie de Priorisation
1. **Identifier les Causes Communes** : Résoudre les problèmes qui affectent plusieurs tests
2. **Fixer les Infrastructures** : Corriger les services et repositories avant les détails
3. **Valider par Batch** : Tester les corrections par groupes cohérents
4. **Célébrer les Jalons** : Reconnaître les améliorations significatives

## 9. Modèle de Contexte Serveur

### Principe
Comprendre l'impact des modifications sur l'état du serveur et la nécessité de redémarrage.

### Règles de Redémarrage
```typescript
// ❌ Modifications src/ → Tests immédiatement
// ✅ Modifications src/ → Demander redémarrage → Tests

// Types de modifications requérant un redémarrage :
- Use cases (src/application/)
- Entités (src/domain/)
- Services (src/infrastructure/)
- Controllers (src/infrastructure/controllers/)
```

### Stratégie de Communication
1. **Identifier le Type de Modification** : Différencier src/ vs test/
2. **Signaler la Nécessité** : Informer du besoin de redémarrage
3. **Attendre Confirmation** : Ne pas tester avant le redémarrage
4. **Valider le Fonctionnement** : Confirmer que les modifications sont actives

## 10. Modèle de Résolution Systématique

### Principe
Suivre une approche structurée pour diagnostiquer et résoudre les problèmes.

### Checklist de Diagnostic
1. **Lire l'Erreur** : Comprendre le message d'erreur exact
2. **Identifier la Source** : Localiser le fichier et la ligne problématique
3. **Analyser le Contexte** : Comprendre la logique métier concernée
4. **Évaluer l'Impact** : Mesurer les conséquences de la correction
5. **Implémenter la Solution** : Corriger de manière ciblée
6. **Valider la Correction** : Tester la solution
7. **Vérifier la Régression** : S'assurer de ne pas casser d'autres fonctionnalités

## 11. Modèle de Résolution des Inadéquations DTO

### Principe
Gérer les cas où les champs des tests ne correspondent pas aux DTOs de l'implémentation.

### Patterns de Diagnostic
```typescript
// Erreur typique : Champ inexistant dans le DTO
"property updateReason should not exist"

// Analyse : Vérifier le DTO réel
// Tests utilisent : "updateReason"
// DTO attend : "reason"
```

### Stratégie de Résolution
1. **Identifier la Divergence** : Comparer les champs des tests vs DTO
2. **Analyser l'Intention Métier** : Comprendre si le champ est obligatoire ou optionnel
3. **Choisir la Correction** : Modifier les tests ou le DTO selon la logique métier
4. **Vérifier la Cohérence** : S'assurer que la correction respecte les autres usages

### Application Pratique
```gherkin
# ❌ Champ incorrect dans les tests
"updateReason": "Extended validity period"

# ✅ Champ correct selon le DTO
"reason": "Extended validity period"
```

### Considérations Métier
- Vérifier si le champ est optionnel (seller pas toujours obligé de donner la raison)
- Analyser l'intention originale du développeur
- Maintenir la cohérence avec l'API existante

## Conclusion

Ces modèles mentaux forment un framework de pensée pour l'exécution autonome des tests blackbox. Ils permettent :

- **Diagnostic Rapide** : Identifier rapidement les causes racines
- **Résolution Efficace** : Appliquer les bonnes stratégies de correction
- **Prévention des Régressions** : Éviter de casser des fonctionnalités existantes
- **Progression Mesurable** : Maintenir la motivation par des jalons clairs

L'application systématique de ces modèles améliore la qualité et la vitesse de résolution des problèmes dans les tests blackbox.