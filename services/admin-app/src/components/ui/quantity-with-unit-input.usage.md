# Où utiliser `QuantityWithUnitInput` (admin-app)

**Règle :** Partout où un champ formulaire représente une **quantité avec unité** (poids, longueur, capacité), utiliser `QuantityWithUnitInput` et **ne plus gérer l’unité à la main** (plus d’input number seul avec "kg" ou "cm" en label).

---

## 1. Annonces

| Fichier | Objet manipulé | Champ | Unité de retour | Config à définir dans la page |
|---------|----------------|-------|------------------|--------------------------------|
| `app/[locale]/announcements/page.tsx` | Annonce (create/edit) | `weight` | kg | Masse (kg) : kg, g, t |
| idem | idem | `length` | cm | Longueur (cm) : m, dm, cm, mm |
| idem | idem | `thickness` | cm | Longueur (cm) : m, dm, cm, mm |

**Steps / payload :**  
- FormData (create) : `weight`, `length`, `thickness` (déjà en number).  
- Update : `updateData.weight`, `updateData.length`, `updateData.thickness` (number).  
- Backend : annonces-service, DTO en kg / cm.

---

## 2. Transporteurs (admin)

| Fichier | Objet | Champ | Unité de retour | Config |
|---------|--------|-------|------------------|--------|
| `app/[locale]/transporters/page.tsx` | Transporter | `capacityWeight` | g | Masse (g) : kg, g |
| idem | idem | `capacityHeight` | cm | Longueur (cm) : m, dm, cm, mm |
| idem | idem | `capacityWidth` | cm | Longueur (cm) : m, dm, cm, mm |

**Steps :**  
- Submit : `formData.get('capacityWeight')` etc. → parseInt.  
- Backend : logistics-service, `capacityWeight` (integer), `capacityHeight` / `capacityWidth` (varchar). Stocker en cm (number) puis envoyer selon API (string ou number).

---

## 3. Transporteurs (mon agence)

| Fichier | Objet | Champ | Unité de retour | Config |
|---------|--------|-------|------------------|--------|
| `app/[locale]/my-agency/transporters/page.tsx` | Transporter | `capacityWeight` | g | Masse (g) : kg, g |
| idem | idem | `capacityHeight` | cm | Longueur (cm) |
| idem | idem | `capacityWidth` | cm | Longueur (cm) |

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
| `app/[locale]/agency-pricings/page.tsx` | AgencyPricing | `maxWeightKg` | kg | Masse (kg) : t, kg, g |
| `app/[locale]/my-agency/pricing/page.tsx` | Pricing | `maxWeightKg` | kg | Masse (kg) : t, kg, g |

**Steps :**  
- Submit : `formData.get('maxWeightKg')` → Number.  
- Backend : selon API (souvent kg).

---

## 7. Paramètres logistique (paliers de poids)

| Fichier | Objet | Champs | Unité de retour | Config |
|---------|--------|--------|------------------|--------|
| `components/settings/PriceTiersEditor.tsx` | Tier (pricing) | `minKg`, `maxKg` par palier | kg | Masse (kg) : t, kg, g |
| idem | Aperçu calcul | `previewWeight` (input “Poids (kg)”) | kg | idem |

**Steps :**  
- Chaque ligne de palier : 2 champs (Poids Min, Poids Max).  
- Bloc “Aperçu du calcul” : 1 champ Poids (kg).  
- State : `tiers[].minKg`, `tiers[].maxKg`, `previewWeight`.

---

## Récap par type d’unité

- **Masse en kg (returnUnit: kg) :** annonces `weight`, agency-pricings `maxWeightKg`, my-agency pricing `maxWeightKg`, PriceTiersEditor `minKg`/`maxKg`/`previewWeight`.
- **Masse en g (returnUnit: g) :** transporteurs `capacityWeight`, points relais/dépôts `capacityWeightGrams`.
- **Longueur en cm (returnUnit: cm) :** annonces `length`/`thickness`, transporteurs et points relais `capacityHeight`/`capacityWidth` ou `capacityHeightCm`/`capacityWidthCm`.

Chaque page définit sa propre config (units avec `id`, `shortLabel`, `longLabel`, `factorToBase`) et la passe en prop au composant.
