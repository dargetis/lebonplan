# 🎨 Guide de Style - LeBonPlan

## Configuration Standardisée

Ce monorepo utilise une configuration **Prettier + ESLint** standardisée pour garantir un style de code cohérent dans tous les services.

## 🚀 Commandes Disponibles

### Formatage du Code
```bash
# Formater tout le monorepo
pnpm format

# Vérifier le formatage (sans modifier)
pnpm format:check

# Formater un service spécifique
cd services/escrow-sales-service
pnpm format
```

### Linting et Correction
```bash
# Linter tout le monorepo
pnpm lint

# Corriger automatiquement les erreurs ESLint
pnpm lint:fix

# Linter un service spécifique
cd services/escrow-sales-service
pnpm lint:fix
```

## ⚙️ Configuration

### Prettier (.prettierrc)
```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "tabWidth": 2,
  "useTabs": false,
  "printWidth": 100,
  "semi": true,
  "bracketSpacing": true,
  "arrowParens": "avoid"
}
```

### ESLint (eslint.config.mjs)
- ✅ **TypeScript** : Règles strictes mais pratiques
- ✅ **Prettier** : Désactive les conflits de formatage
- ✅ **Chai** : Support des tests avec chai-friendly
- ⚠️ **Types `any`** : Autorisés mais avec warnings

## 🔧 Résolution des Conflits

### Problème : "Auto-formatage cause des erreurs"
**Solution** : La configuration ESLint désactive ses règles de formatage et laisse Prettier gérer tout le style.

### Problème : "Alignements incorrects"
**Solution** : Utilisez `pnpm format` puis `pnpm lint:fix` dans cet ordre.

## 📁 Structure des Fichiers

```
lebonplan/
├── .prettierrc              # Configuration Prettier globale
├── .prettierignore          # Fichiers ignorés par Prettier
├── eslint.config.mjs        # Configuration ESLint globale
├── package.json             # Scripts de formatage globaux
└── services/
    ├── escrow-sales-service/
    │   ├── eslint.config.mjs    # Configuration ESLint du service
    │   └── package.json         # Scripts du service
    └── ...
```

## 🎯 Bonnes Pratiques

1. **Avant de commiter** : `pnpm format && pnpm lint:fix`
2. **En cas de conflit** : Toujours formater AVANT de linter
3. **Types `any`** : Utilisez avec parcimonie, préférez les interfaces
4. **Variables non utilisées** : Préfixez avec `_` (ex: `_request`)

## 🚨 Dépannage

### Erreur : "Unsafe assignment of any value"
```typescript
// ❌ Problématique
const data = response.data; // any

// ✅ Solution
const data = response.data as MyInterface;
// ou
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
const data = response.data;
```

### Erreur : "Unused variable"
```typescript
// ❌ Problématique
function myFunc(request: Request) {
  throw new Error('Not implemented');
}

// ✅ Solution
function myFunc(_request: Request) {
  throw new Error('Not implemented');
}
```

## 📝 Notes Importantes

- **Prettier** gère le formatage (indentation, espaces, etc.)
- **ESLint** gère la logique (types, variables non utilisées, etc.)
- Les deux outils sont **synchronisés** et ne se battent plus
- Configuration **identique** dans tous les services
