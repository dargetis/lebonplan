# Exemple d'utilisation du PriceDisplayMode

## Vue d'ensemble

Le système de `priceDisplayMode` permet aux vendeurs de choisir comment afficher leurs prix aux acheteurs :

- **`without_commission`** : L'acheteur voit le prix sans commission (plus attractif)
- **`with_commission`** : L'acheteur voit le prix final avec commission incluse (plus simple)

## Exemples de calculs

### Exemple 1 : Prix sans commission
```json
{
  "price": 500000,
  "discount": 50000,
  "priceDisplayMode": "without_commission",
  "categoryId": "electronics"
}
```

**Résultat :**
- Prix original : 500,000 XAF
- Remise : 50,000 XAF
- Prix après remise : 450,000 XAF
- Commission (7.5%) : 33,750 XAF
- **Prix affiché à l'acheteur : 450,000 XAF**
- **Montant reçu par le vendeur : 450,000 XAF**

### Exemple 2 : Prix avec commission
```json
{
  "price": 500000,
  "discount": 50000,
  "priceDisplayMode": "with_commission",
  "categoryId": "electronics"
}
```

**Résultat :**
- Prix original : 500,000 XAF
- Remise : 50,000 XAF
- Prix après remise : 450,000 XAF
- Commission (7.5%) : 33,750 XAF
- **Prix affiché à l'acheteur : 483,750 XAF**
- **Montant reçu par le vendeur : 450,000 XAF**

## API Endpoints

### 1. Créer une annonce avec priceDisplayMode
```http
POST /announcements
Content-Type: application/json

{
  "title": "iPhone 14 Pro",
  "description": "Téléphone en excellent état",
  "price": 500000,
  "discount": 50000,
  "priceDisplayMode": "with_commission",
  "categoryId": "electronics",
  "city": "Douala",
  "district": "Ngousso",
  "brand": "Apple"
}
```

### 2. Calculer le prix d'affichage
```http
GET /announcements/price-display/calculate?price=500000&discount=50000&priceDisplayMode=with_commission&categoryId=electronics
```

**Réponse :**
```json
{
  "displayPrice": 483750,
  "sellerReceives": 450000,
  "commission": 33750,
  "commissionPercentage": 7.5,
  "originalPrice": 500000,
  "discount": 50000,
  "priceDisplayMode": "with_commission"
}
```

### 3. Récupérer une annonce (avec calcul automatique)
```http
GET /announcements/announcement-id
```

**Réponse :**
```json
{
  "data": {
    "id": "announcement-id",
    "title": "iPhone 14 Pro",
    "price": 500000,
    "discount": 50000,
    "priceDisplayMode": "with_commission",
    "priceDisplay": {
      "displayPrice": 483750,
      "sellerReceives": 450000,
      "commission": 33750,
      "commissionPercentage": 7.5,
      "originalPrice": 500000,
      "discount": 50000,
      "priceDisplayMode": "with_commission"
    },
    "category": {
      "id": "electronics",
      "name": "Électronique"
    }
  }
}
```

## Optimisations de performance

### Calcul en lot
Le service utilise une optimisation pour calculer les prix de plusieurs annonces en une seule fois :

```typescript
// Au lieu de calculer chaque annonce individuellement
const results = announcements.map(announcement => 
  calculatePrice(announcement) // N appels
);

// Le service calcule en lot
const results = calculateDisplayPricesForAnnouncements(announcements); // 1 appel optimisé
```

### Cache des commissions
Les commissions sont mises en cache par tranche de prix pour éviter les recalculs inutiles.

## Migration des données existantes

Pour les annonces existantes sans `priceDisplayMode`, la valeur par défaut est `without_commission`.

## Tests

Exécuter les tests :
```bash
npm test -- price-display.service.spec.ts
```

## Impact sur les performances

- **Avant** : Calcul individuel pour chaque annonce (N appels)
- **Après** : Calcul en lot optimisé (1 appel avec cache)
- **Gain estimé** : 60-80% de réduction du temps de calcul pour les listes d'annonces
