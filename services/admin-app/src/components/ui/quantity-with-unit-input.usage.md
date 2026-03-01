# Où utiliser `QuantityWithUnitInput` (admin-app)

**Règle :** Partout où un champ formulaire représente une **quantité avec unité** (poids, longueur, capacité), utiliser `QuantityWithUnitInput` et **ne plus gérer l’unité à la main** (plus d’input number seul avec "kg" ou "cm" en label).

---

## 1. Annonces

| Fichier | Objet manipulé | Champ | Unité de retour | Config à définir dans la page |
|---------|----------------|-------|------------------|--------------------------------|
| `app/[locale]/announcements/page.tsx` | Annonce (create/edit) | `weightGrams` | g | Masse affichée en kg, convertie en g au submit |
| idem | idem | `lengthCm` | cm | Longueur (cm) : m, dm, cm, mm |
| idem | idem | `thicknessCm` | cm | Longueur (cm) : m, dm, cm, mm |

**Steps / payload :**  
- FormData (create) : `weightKg` côté UI, converti en `weightGrams` au submit.  
- Update : `updateData.weightGrams`, `updateData.lengthCm`, `updateData.thicknessCm`.  
- Backend : annonces-service, DTO en grammes / cm.

---

## 2. Transporteurs (admin)

| Fichier | Objet | Champ | Unité de retour | Config |
|---------|--------|-------|------------------|--------|
| `app/[locale]/transporters/page.tsx` | Transporter | `capacityWeightGrams` | g | Masse (g) : kg, g |
| idem | idem | `capacityHeightCm` | cm | Longueur (cm) : m, dm, cm, mm |
| idem | idem | `capacityWidthCm` | cm | Longueur (cm) : m, dm, cm, mm |

**Steps :**  
- Submit : `formData.get('capacityWeightGrams')` etc. → parseInt.  
- Backend : logistics-service, champs numériques en grammes / cm.

---

## 3. Transporteurs (mon agence)

| Fichier | Objet | Champ | Unité de retour | Config |
|---------|--------|-------|------------------|--------|
| `app/[locale]/my-agency/transporters/page.tsx` | Transporter | `capacityWeightGrams` | g | Masse (g) : kg, g |
| idem | idem | `capacityHeightCm` | cm | Longueur (cm) |
| idem | idem | `capacityWidthCm` | cm | Longueur (cm) |

**Même logique** que transporteurs admin (form submit, backend logistics).

---

## 4. Points relais / Dépôts (admin)

| Fichier | Objet | Champ | Unité de retour | Config |
|---------|--------|-------|------------------|--------|
| `app/[locale]/relay-points/page.tsx` | RelayPoint | `capacityWeightGrams` | g | Masse (g) : kg, g |
| idem | idem | `capacityHeightCm` | cm | Longueur (cm) |
| idem | idem | `capacityWidthCm` | cm | Longueur (cm) |
| `app/[locale]/depots/page.tsx` | RelayPoint | idem | idem | idem |

**Steps :**  
- Submit : `formData.get('capacityWeightGrams')`, etc. → parseInt.  
- Backend : logistics-service, champs en grammes / cm.

---

## 5. Points relais (mon agence)

| Fichier | Objet | Champ | Unité de retour | Config |
|---------|--------|-------|------------------|--------|
| `app/[locale]/my-agency/relay-points/page.tsx` | RelayPoint | `capacityWeightGrams` | g | Masse (g) |
| idem | idem | `capacityHeightCm` | cm | Longueur (cm) |
| idem | idem | `capacityWidthCm` | cm | Longueur (cm) |

---

## 6. Tarifs agence (poids max)

| Fichier | Objet | Champ | Unité de retour | Config |
|---------|--------|-------|------------------|--------|
| `app/[locale]/agency-pricings/page.tsx` | AgencyPricing | `maxWeightGrams` | g | Masse affichée en g |
| `app/[locale]/my-agency/pricing/page.tsx` | Pricing | `maxWeightGrams` | g | Masse affichée en g |

**Steps :**  
- Submit : `formData.get('maxWeightGrams')` → Number.  
- Backend : API normalisée en grammes.

---

## 7. Paramètres logistique (paliers de poids)

| Fichier | Objet | Champs | Unité de retour | Config |
|---------|--------|--------|------------------|--------|
| `components/settings/PriceTiersEditor.tsx` | Tier (pricing) | `minWeightGrams`, `maxWeightGrams` par palier | g | Masse affichée en g |
| idem | Aperçu calcul | `previewWeightGrams` | g | idem |

**Steps :**  
- Chaque ligne de palier : 2 champs (Poids Min, Poids Max).  
- Bloc “Aperçu du calcul” : 1 champ Poids en grammes.  
- State : `tiers[].minWeightGrams`, `tiers[].maxWeightGrams`, `previewWeightGrams`.

---

## Récap par type d’unité

- **Masse en kg (UI seulement) :** annonces `weightKg` local, converti en `weightGrams` au submit.
- **Masse en g (returnUnit: g) :** agency-pricings `maxWeightGrams`, tiers `minWeightGrams`/`maxWeightGrams`, transporteurs `capacityWeightGrams`, points relais/dépôts `capacityWeightGrams`.
- **Longueur en cm (returnUnit: cm) :** annonces `lengthCm`/`thicknessCm`, transporteurs `capacityHeightCm`/`capacityWidthCm`, points relais `capacityHeightCm`/`capacityWidthCm`.

Chaque page définit sa propre config (units avec `id`, `shortLabel`, `longLabel`, `factorToBase`) et la passe en prop au composant.
