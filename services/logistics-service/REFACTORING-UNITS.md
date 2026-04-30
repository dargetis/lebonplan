# Refactoring : unités et cohérence (poids, dimensions)

**Public** : futur moi / équipe.  
**Objectif** : documenter les unités utilisées en base et dans les services, les incohérences et les risques, pour un refactoring ultérieur.

---

## Philosophie : tout en unité de base, entier quand c’est possible

- **Vision à terme : personne ne stocke en kg.** Tout le monde stocke en **grammes** pour être cohérent (annonces, packages, relay_points, transporteurs, tarifs). Une seule unité de persistance = moins d’erreurs, code maintenable.
- **UI** : le sélecteur / convertisseur en front (ex. saisie ou affichage en kg) garde l’expérience simple pour l’utilisateur ; la conversion kg ↔ grammes se fait uniquement à l’interface, jamais en base.
- **Stocker dans l’unité de base** : moins de décimales = moins de problèmes de précision (comme les montants en **centimes** en finance / médical). Poids → **grammes** (integer). Dimensions → **cm** (integer).
- **Ne jamais stocker** des grandeurs numériques en **chaîne** (varchar) : pas de `"100cm"` en base. Une seule convention (entier + unité dans le nom ou la doc) sur toute la chaîne de services.

---

## 1. Réponses directes aux questions

### 1.1 `address.dto.ts` – support des flottants (string → number)

La fonction `toNumber()` utilise **`Number(value)`** (et non `parseInt`/`parseFloat`). Donc :
- Les chaînes décimales sont bien gérées : `"4.056"` → `4.056`.
- Pas de cast entier : pas de perte de précision sur lat/lng ou précision, pas d’erreur métier.
- Un commentaire a été ajouté dans le code pour éviter qu’un futur correctif n’introduise un `parseInt` par erreur.

### 1.2 `agency_pricings` – unité du poids jusqu’en base

**État actuel** : tout est en **kg** (DTO `maxWeightKg`, colonne `max_weight_kg`). **Vision à terme** : comme le reste du domaine, stocker en **grammes** (`max_weight_grams`) pour cohérence ; l’UI avec sélecteur peut continuer à afficher/saisir en kg et convertir à la frontière.

### 1.3 Transporters – unités en base

| Colonne / champ   | Type DB   | Unité réelle en usage | Remarque |
|-------------------|-----------|------------------------|----------|
| `capacity_weight` | `integer` | **Grammes**           | Le DTO et les tests (ex. "50kg" = 50000) utilisent des grammes. Le nom de colonne ne contient pas l’unité → risque de confusion. |
| `capacity_height` | `varchar(50)` | **Chaîne libre** (ex. `"100cm"`, `"50"`) | Pas d’unité normalisée en base ; pas de nombre exploitable sans parsing. |
| `capacity_width`  | `varchar(50)` | **Chaîne libre** (ex. `"80cm"`)          | Idem. |

Donc :
- **Poids** : stocké en **grammes** (convention code/tests), mais le nom de colonne ne le dit pas.
- **Hauteur / largeur** : stockées en **chaînes** (ex. `"100cm"`), pas en entier comme pour les points relais → incohérence avec `relay_points` et `packages`.

### 1.4 Table des prix (agency_pricings)

Comme en 1.2 : **tout est en KG** (DTO, colonne `max_weight_kg`, repository, services). Aucune conversion à prévoir pour cette table.

---

## 2. Synthèse des unités par entité (état actuel)

| Entité / table      | Poids                    | Hauteur / largeur      |
|---------------------|--------------------------|-------------------------|
| **relay_points**    | `capacity_weight_grams` → **grammes** (integer) | `capacity_height_cm` / `capacity_width_cm` → **cm** (integer) |
| **packages**        | `weight_grams` → **grammes** (integer)           | `height_cm` / `width_cm` → **cm** (integer) |
| **transporters**    | `capacity_weight` → **grammes** (integer, nom sans unité) | `capacity_height` / `capacity_width` → **chaîne** (varchar, ex. "100cm") |
| **agency_pricings** | `max_weight_kg` → **kg** (integer)               | — |
| **Announcement (Mongo, annonces)** | `weight` → **grammes** (convention cible ; aujourd’hui encore en kg Float en base) | `length` / `thickness` → **cm** (integer ou float cm) |

**Où les dimensions/capacités sont stockées en chaîne (varchar) :**  
Uniquement la table **transporters** : `capacity_height` et `capacity_width` en `varchar(50)`. Aucune autre entité du domaine logistique (relay_points, packages, agency_pricings, annonces côté mapping) ne stocke poids ou dimensions en chaîne ; partout ailleurs c’est integer (grammes ou cm) ou float avec convention claire (annonces). Donc un seul point à corriger en refacto : migrer ces deux colonnes transporteurs vers integer cm.

---

## 2bis. Module annonces (announcements-service)

Les annonces exposent un **poids** et des **dimensions** (longueur, épaisseur) utilisés par la logistique pour le calcul du tarif et la création du colis.

### Stockage (MongoDB / Prisma)

- **Modèle `Announcement`** : champs `weight`, `length`, `thickness` en `Float?`. Aucune unité dans le nom des champs.
- **Convention cible (alignée reste du domaine logistique)** :
  - `weight` → **grammes** (integer de préférence, comme packages / relay_points).
  - `length` → **cm** (integer).
  - `thickness` → **cm** (integer).
- **État actuel** : en Mongo et dans les DTOs le poids est encore en **kg** ; la logistique convertit kg → grammes à la création du colis. Lors d’un refacto annonces, migrer `weight` vers grammes en base + adapter DTOs et mapping.

### DTOs (create / update) – état actuel

- `weight` : nombre, aujourd’hui **kg** (min 0, max 100_000). Cible : **grammes**.
- `length` : nombre, **cm**, min 0, max 50_000.
- `thickness` : nombre, **cm**, min 0, max 50_000.

### Utilisation côté logistique (état actuel)

- **Port `AnnounceService`** (`AnnounceInfo.dimensions`) : aujourd’hui `weightKg`, `lengthCm`, `thicknessCm`. Cible : exposer `weightGrams` (plus de kg côté annonces).
- **Mapping HTTP** : `announcement.weight` (kg) → `dimensions.weightKg` ; puis à la création du colis `weightKg * 1000` → `weightGrams`. Cible : `announcement.weight_grams` → `dimensions.weightGrams` → package sans conversion.
- **Création de colis** : aujourd’hui `weightKg * 1000` → `weightGrams`. À terme : annonces et tout le monde en **grammes** → plus de conversion, on utilise directement `weightGrams`.
- **Tarification** : aujourd’hui en kg. À terme : entrée du calcul en grammes ; conversion grammes → kg uniquement si besoin pour une formule métier (un seul endroit), ou tout passer en grammes côté calcul.

**Vision à terme** : **personne** ne stocke en kg. Tout en **grammes** (annonces, packages, relay_points, transporteurs, tarifs). L’UI garde un sélecteur auto-convertisseur (saisie en kg pour l’utilisateur) ; la persistance et les échanges entre services restent en grammes, ce qui simplifie la cohérence et la maintenabilité.

---

## 3. Problèmes et risques

1. **Transporters – poids**  
   La colonne s’appelle `capacity_weight` sans suffixe d’unité. En code et en tests, la valeur est en **grammes**. Tout nouveau code qui supposerait des kg (comme pour `agency_pricings`) ferait une erreur métier (facteur 1000).

2. **Transporters – hauteur / largeur**  
   Stockage en `varchar` (ex. `"100cm"`). Pour comparer avec des dimensions de colis ou de points relais (entiers en cm), il faut parser la chaîne. Aujourd’hui, aucun service ne fait de comparaison directe transporter vs package/relay sur ces champs ; si on l’ajoute un jour sans parser l’unité, bugs ou incohérences garantis.

3. **Mélange kg vs grammes**  
   - `agency_pricings` : **kg**.  
   - `relay_points`, `packages`, `transporters` (poids) : **grammes**.  
   Les services qui utilisent à la fois tarifs (kg) et capacités (grammes) doivent convertir (ex. multiplier par 1000 ou diviser) au bon endroit. Toute logique qui mélangerait kg et grammes sans conversion est un risque.

4. **DTO / Transform**  
   Les DTOs qui acceptent string ou number et utilisent `Number(value)` (comme pour les coordonnées) conservent les décimales. Remplacer par `parseInt` sur ces champs introduirait des bugs (géolocalisation, etc.).

5. **Annonces – poids en kg aujourd’hui, cible grammes**  
   En base (Mongo), `weight` est encore en **kg** (float) ; la convention cible est **grammes** (comme packages/relay_points). Les champs n’ont pas d’unité dans le nom (`weight`, `length`, `thickness`). Lors du refacto : migrer `weight` vers **grammes** (integer), nommer explicitement (ex. `weight_grams`) si possible, et adapter DTOs + mapping logistique pour supprimer la conversion kg → grammes à la création du colis.

---

## 4. Recommandations pour le refactoring futur

1. **Nommer explicitement l’unité en base**  
   - Option : renommer `transporters.capacity_weight` en `capacity_weight_grams` (migration + mise à jour du schéma Drizzle) pour alignement avec `relay_points` et éviter la confusion kg/grammes.

2. **Supprimer le stockage en chaîne pour les dimensions transporteurs**  
   - **Ne pas** garder `capacity_height` / `capacity_width` en varchar avec un parser : c’est la source d’erreurs et d’incohérence.  
   - **Migrer** vers **integer (cm)** : colonnes `capacity_height_cm` / `capacity_width_cm`, comme pour relay_points et packages. Migration des données existantes : parser une fois les valeurs actuelles ("100cm" → 100) puis supprimer les anciennes colonnes.  
   - Après migration, **aucune** dimension ou capacité ne doit être stockée en chaîne dans le domaine logistique.

3. **Centraliser les conversions**  
   - Un module du type `units.ts` (ex. `kgToGrams`, `gramsToKg`) pour les endroits qui mélangent encore kg et grammes (ex. annonces → package, tarifs par kg).  
   - **Pas** de fonction du type `parseDimensionCm(s: string)` comme solution de fond : l’objectif est de ne plus avoir de dimensions en chaîne en base.

4. **Tests et garde-fous**  
   - Tests unitaires sur les conversions et le parsing.  
   - En refacto, vérifier tous les appels à `capacity_weight`, `maxWeightKg`, `weightGrams`, etc. pour s’assurer que les comparaisons et calculs restent en une seule unité (ou passent par le module de conversion).

5. **Documentation dans le code**  
   - Commentaires en tête des schémas DTO/DB qui précisent l’unité (ex. "toujours en grammes", "toujours en kg", "toujours en cm").  
   - Ne pas utiliser `parseInt` sur les champs géographiques ou dimensionnels décimaux ; garder `Number()` (ou équivalent) et le documenter (comme pour `address.dto.ts`).

---

## 5. Où les unités sont utilisées (pour le refacto)

- **agency_pricings** : `agency-pricing.repository.ts` (filtre `maxWeightKg`), `delivery-pricing.service.ts` (totalWeightKg vs maxWeightKg). Tout en kg.
- **relay_points** : `relay-point.repository.ts`, `relay-point.service.ts` (comparaisons poids en grammes, dimensions en cm). Cohérent en grammes + cm.
- **packages** : `package.repository.ts`, `delivery.repository.ts` (weight_grams, height_cm, width_cm). Cohérent.
- **transporters** : `transporter.repository.ts` (capacity_weight, capacity_height, capacity_width). Poids en grammes par convention ; height/width en chaîne, pas de comparaison numérique avec packages/relay pour l’instant.
- **annonces** : `announcements-service` (Prisma `Announcement.weight`, `length`, `thickness` en kg/cm). Côté logistique : `announce.service` (port `AnnounceInfo.dimensions` en kg/cm), `http-announce.service.ts` / `announce.http.service.ts` (mapping), `order-payment-completed.consumer` (conversion kg → grammes pour le package, length/thickness → height/width en cm).

En faisant le refactoring, parcourir ces fichiers et tout flux qui combine poids (kg vs g) ou dimensions (cm integer vs string) pour appliquer les conversions au même endroit et éviter les doublons ou oublis.
