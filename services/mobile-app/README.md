# LeBonPlan Mobile

Application mobile Flutter pour la gestion des livraisons et colis.

## Fonctionnalités

### Pour tous les utilisateurs
- **Authentification** : Connexion email/mot de passe, inscription, vérification email, réinitialisation mot de passe
- **Scanner QR** : Scanner les QR codes des colis pour faire avancer les livraisons
- **Suivi de colis** : Rechercher et suivre un colis par son code de suivi

### Pour les Transporteurs
- **Mes livraisons** : Liste des étapes de livraison (en cours / historique)
- Scanner pour prendre en charge ou livrer les colis

### Pour les Points Relais
- **Mon point relais** : Liste des colis présents au point relais
- Scanner pour réceptionner ou remettre les colis

### Pour les Gestionnaires d'agence (Agency Owner)
- **Mon agence** : Voir/modifier les informations de l'agence
- **Transporteurs** : CRUD des transporteurs de l'agence
- **Points relais** : CRUD des points relais de l'agence
- **Invitations** : Générer des liens d'invitation (deep links)

## Architecture

```
lib/
├── app/
│   ├── api/           # Dio client, interceptors
│   ├── models/        # DTOs avec json_serializable
│   ├── providers/     # State management (Riverpod)
│   ├── repositories/  # Data access layer
│   ├── router/        # Navigation (go_router)
│   ├── storage/       # Secure storage pour token
│   └── theme/         # Thème de l'app
├── features/
│   ├── auth/          # Login, register, verify, forgot password
│   ├── home/          # Dashboard
│   ├── scan/          # QR code scanner
│   ├── transporter/   # Écrans transporteur
│   ├── relay_point/   # Écrans point relais
│   ├── agency/        # Écrans agency owner
│   ├── tracking/      # Suivi de colis
│   ├── invitation/    # Deep link invitation
│   └── profile/       # Profil utilisateur
└── main.dart
```

## Technologies

- **Flutter 3.10+**
- **Riverpod** : State management
- **go_router** : Navigation et deep links
- **Dio** : HTTP client
- **flutter_secure_storage** : Stockage sécurisé du token
- **mobile_scanner** : Scan QR codes
- **app_links** : Deep linking

## Configuration

### Variables d'environnement

Les URLs des services sont configurées dans `lib/app/env.dart`.

Pour le développement, les valeurs par défaut sont :
- Users Service : `http://localhost:3001`
- Logistics Service : `http://localhost:3005`
- Notifications Service : `http://localhost:3002`

Pour tester sur un émulateur Android, remplacer `localhost` par `10.0.2.2`.

### Deep Links (Android)

Le schéma d'URL pour les invitations est : `lebonplan://invitation?type=transporter&agencyName=MonAgence`

Configuration dans `android/app/src/main/AndroidManifest.xml`.

## Commandes

```bash
# Installer les dépendances
flutter pub get

# Générer le code (json_serializable)
dart run build_runner build --delete-conflicting-outputs

# Lancer l'app (debug)
flutter run

# Build APK release
flutter build apk --release

# Build iOS (macOS requis)
flutter build ios --release
```

## Endpoints utilisés

### Users Service (`/auth/*`, `/users/*`)
- `POST /auth/login` - Connexion
- `POST /auth/register` - Inscription
- `POST /auth/verify-account` - Vérification email
- `POST /auth/resend-code` - Renvoyer code
- `POST /auth/forget-password/email` - Demander reset
- `POST /auth/forget-password/code` - Vérifier code reset
- `POST /auth/forget-password/reset` - Reset password
- `GET /users/profile/me` - Profil utilisateur
- `GET /users/search` - Recherche utilisateurs

### Logistics Service (`/packages/*`, `/deliveries/*`, `/agencies/*`, etc.)
- `POST /packages/scan` - Scanner QR code
- `GET /packages/:code/tracking` - Suivi colis
- `GET /packages/at-relay-point/:id` - Colis au point relais
- `GET /deliveries/my-steps` - Mes étapes de livraison
- `GET /agencies/me` - Mon agence
- `POST /agencies/register` - Créer agence
- `PUT /agencies/me/update` - Modifier agence
- `GET /agencies/:id/transporters` - Transporteurs agence
- `POST /agencies/:id/transporters` - Créer transporteur
- `PUT /agencies/:id/transporters/:tid` - Modifier transporteur
- `DELETE /agencies/:id/transporters/:tid` - Supprimer transporteur
- `GET /agencies/:id/relay-points` - Points relais agence
- `POST /agencies/:id/relay-points` - Créer point relais
- `PUT /agencies/:id/relay-points/:rpid` - Modifier point relais
- `DELETE /agencies/:id/relay-points/:rpid` - Supprimer point relais
- `GET /transporters/by-representant/:id` - Mes véhicules
- `GET /relay-points/by-representant/:id` - Mes points relais

## Notes

- Aucune modification du backend n'est requise
- L'invitation fonctionne en "UX-only" : le gestionnaire génère un lien, l'invité crée son compte, puis le gestionnaire l'associe manuellement via CRUD
