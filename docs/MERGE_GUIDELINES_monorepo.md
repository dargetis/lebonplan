# Documentation : Fusion des branches avec réorganisation temporaire des dossiers

## Contexte

Dans la transition vers une nouvelle structure **monorepo** utilisant **Turborepo** et **PNPM**, les développeurs doivent gérer la fusion des branches de fonctionnalités (`feature branches`) qui utilisent encore l'ancienne organisation des dossiers.

Pour éviter les conflits liés à la réorganisation des dossiers `services/`, on propose une méthode temporaire consistant à :

1. Déplacer temporairement les dossiers de service à la racine,
2. Effectuer la fusion (`merge`) de la branche de fonctionnalité,
3. Puis replacer les dossiers dans leur emplacement `services/`.

---

## Étapes recommandées pour fusionner une branche feature

### 1. Déplacer temporairement les services à la racine

```bash
mv services/announcements-service ./
mv services/users-service ./
mv services/notifications-service ./
```

### 2. Ajouter et valider les changements

```bash
git add .
git commit -m "Merged dev-feature-branch into restored structure"
```

### 3. Replacer les dossiers dans le dossier `services/`

```bash
mv announcements-service services/
mv users-service services/
mv notifications-service services/
```

### 4. Ajouter et valider la réorganisation

```bash
git add .
git commit -m "Reapply folder reorganization after merging dev-feature-branch"
```

---

## Pourquoi cette méthode ?

* Cette approche évite les conflits de fusion liés à la structure des dossiers.
* Elle facilite l'intégration des branches existantes dans la nouvelle organisation monorepo.
* Elle garantit que le code reste organisé et cohérent après fusion.