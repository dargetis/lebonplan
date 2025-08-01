# Cahier des Charges Consolidé - LeBonPlan v1.0.0

*Document consolidé regroupant toutes les spécifications, décisions techniques et exigences du projet*

## 1. CONTEXTE DU PROJET

### 1.1 Vue d'Ensemble
**LeBonPlan** est une plateforme de vente en ligne permettant aux utilisateurs camerounais de vendre et acheter des articles d'occasion ou neufs. La plateforme intègre un système de paiement automatisé sécurisé (Orange Money, MTN MoMo), des points de dépôt/retrait locaux et un système de séquestre pour garantir une expérience fluide.

**Objectif principal :** Garantir une expérience sécurisée pour vendeurs et acheteurs avec suivi des livraisons et confirmation de réception avant libération des paiements.

### 1.2 Entité Responsable
- **Entreprise :** Camfid Engineering Sarl  
- **Localisation :** Limbé, Cameroun
- **Contact :** stephan.notsawotanda@camfidengineering.com / 0676332863

### 1.3 Périmètre Technique
- **Architecture :** Microservices NestJS avec communication Kafka
- **Gestionnaire :** Turbopack (monorepo) + PNPM
- **Base de données :** PostgreSQL (production), SQLite (développement)
- **Services existants :** Users, Notifications (MySQL), Announces (MongoDB)
- **Services à développer :** Escrow-Sales, Payment, Logistics, Ads, Admin API

## 2. ARCHITECTURE SYSTÈME

### 2.1 Analyse DDD (Domain-Driven Design)

#### **Bounded Contexts Identifiés :**
- **Payment Domain :** Payment, Method, Payer, OrderId
- **Escrow Sales Domain :** Cart, NegotiationChat, Message, Order, Seller, Buyer, Coupon, Escrow, AnnounceId
- **Announce Domain :** Seller, Announce, Category, Favourite
- **User Domain :** User, Role
- **Notification Domain :** Notification, Notifiable, Channel
- **Logistic Domain :** RelayPoint, Package, Transporter, Status, Seller, Buyer, OrderId
- **Ads Domain :** Advertisement, Type, Announce, Publisher

#### **Communications Inter-Services :**
- **Kafka (Asynchrone) :** Sales ↔ Logistics ↔ Payment pour workflow principal
- **HTTP (Synchrone) :** Appels directs pour consultation temps réel

### 2.2 Décisions Architecturales par Service

#### **Escrow Sales (Clean Architecture + DDD)**
- **Pattern :** Clean Code avec DDD complet
- **Structure :** Entités → Use Cases → Services → Controllers
- **ORM :** Prisma
- **Principe :** Une classe par use case avec fonction execute
- **Communication :** CQRS avec Commands/Queries séparées

#### **Payment & Logistics (Service Pattern)**
- **Pattern :** Service + Repository (DDD allégé)
- **ORM :** Drizzle (optimisation performances)
- **Structure :** Controllers → Services → Repositories
- **Use Cases :** Uniquement pour logique complexe

#### **Admin API (CRUD Auto-généré)**
- **Framework :** Refine + NextJS + nestjsx-crud
- **Principe :** Maximum CRUD auto-générés, endpoints custom si nécessaire
- **Réseau :** Backend admin isolé (Docker), NextJS communique uniquement avec lui

## 3. SPÉCIFICATIONS FONCTIONNELLES

### 3.1 Gestion des Utilisateurs

#### **Types d'Utilisateurs :**
- **Vendeurs :** Inscription, publication annonces, suivi ventes/paiements, réception PDF QR code
- **Acheteurs :** Navigation sans compte, achat direct via paiement mobile, choix point de dépôt
- **Points de relais :** Gestion colis reçus, scan QR codes, marquage états
- **Transporteurs :** Réception notifications assignation, mise à jour statuts transport
- **Administrateurs :** Modération utilisateurs/annonces, gestion transactions/logistique

#### **Fonctionnalités :**
- Inscription email/téléphone avec vérification SMS/email
- Authentification forte (OTP) pour actions sensibles
- Gestion profils avec rôles multiples assignables
- Activation/désactivation sans suppression + notifications comportement

### 3.2 Gestion des Annonces

#### **Publication :**
- Titre, description, photos, prix, état (neuf/occasion), localisation
- Catégories hiérarchiques (8 principales + sous-catégories)
- Attributs spécifiques par catégorie
- Géolocalisation ville/quartier

#### **Catégories Principales :**
1. **Électronique & Multimédia** (Téléphones, Informatique, TV & Son, Photo/Caméras, Consoles)
2. **Mode & Accessoires** (Vêtements, Chaussures, Accessoires, Beauté)
3. **Maison & Électroménager** (Meubles, Électroménager, Cuisine, Décoration, Jardinage)
4. **Automobile & Transport** (Véhicules, Pièces auto/moto)
5. **Immobilier** (Locations, Ventes)
6. **Matériel Professionnel** (Construction, Machines, Médical, Bureau)
7. **Sport & Loisirs** (Équipements sport, Instruments musique, Livres)
8. **Enfants & Bébé** (Vêtements, Jouets, Puériculture)
9. **Agroalimentaire & Produits Locaux** (Produits agricoles, Transformés)

#### **Recherche & Filtrage :**
- Recherche mots-clés, filtres par catégorie, prix, localisation, date
- Système de vues et interactions trackées
- Annonces recommandées basées sur historique

### 3.3 Communication Acheteur-Vendeur

#### **Messagerie Interne :**
- Système de négociation sécurisé sans divulgation coordonnées
- Historique conversations conservé
- Notifications nouveaux messages

#### **Négociations de Prix :**
- Proposition prix par acheteur
- Génération coupons de réduction par vendeur
- Suivi statuts négociations (PENDING, ONGOING, ACCEPTED, REJECTED, EXPIRED)

### 3.4 Gestion du Panier

#### **Fonctionnalités :**
- Ajout articles avec quantités (min 1, max 99)
- Application coupons négociés
- Fusion automatique articles identiques
- Limite 10 articles différents par panier
- Support multi-vendeurs dans une commande

### 3.5 Processus de Commande

#### **Création Commande :**
- Informations acheteur (nom, téléphone, email, localisation)
- Choix point de relais selon géolocalisation
- Validation panier et génération commande multi-vendeurs
- Calcul automatique frais et commissions

#### **Statuts Commande :**
- PENDING → PAYMENT_REQUESTED → PAYMENT_CONFIRMED → PARTIALLY_SHIPPED → PARTIALLY_DELIVERED → FULLY_DELIVERED → COMPLETED

## 4. SYSTÈME DE PAIEMENT

### 4.1 Intégration Orange Money WebPay

#### **Processus d'Authentification :**
- OAuth 2.0 avec client_credentials
- Access_token validité 60 minutes, renouvellement automatique
- Merchant_key pour identification compte marchand

#### **Workflow Paiement :**
1. **Initialisation :** POST `/orange-money-webpay/dev/v1/webpayment`
2. **Paramètres requis :** merchant_key, currency (OUV/dev), order_id, amount, return_url, cancel_url, notif_url
3. **Réponse :** pay_token + payment_url pour redirection
4. **Confirmation :** Webhook POST sur notif_url avec statut final

#### **Statuts Transaction :**
- **INITIATED :** Attente saisie utilisateur
- **PENDING :** Transaction en cours côté Orange
- **SUCCESS :** Paiement confirmé
- **FAILED :** Paiement échoué
- **EXPIRED :** Token expiré (10 minutes par défaut)

#### **Sécurité :**
- Validation notif_token pour authentifier webhooks
- Order_id unique obligatoire
- API Transaction Status pour vérification état

### 4.2 Système de Séquestre

#### **Fonctionnement :**
- Fonds retenus jusqu'à confirmation réception acheteur
- Libération automatique vers vendeur après validation
- Calcul commission plateforme (taux configurable)
- Remboursement automatique en cas d'annulation

### 4.3 Support MTN MoMo

#### **Configuration :**
- Détection automatique opérateur par préfixe numéro
- Processus similaire Orange Money
- APIs dédiées par opérateur

## 5. SYSTÈME LOGISTIQUE

### 5.1 Points de Relais

#### **Gestion :**
- Enregistrement avec coordonnées GPS précises
- Capacités stockage (poids, dimensions)
- Représentant avec contacts multiples (téléphone, email)
- Statuts : ACTIVE, INACTIVE, FULL
- Filtrage par ville/quartier

#### **Fonctionnement :**
- Choix par acheteur selon localisation
- Réception colis avec scan QR obligatoire
- Notification automatique acheteur à réception
- Délai récupération configurable

### 5.2 Système de Transport

#### **Types Transporteurs :**
- **MOTO :** Livraisons locales jusqu'à 5kg
- **TAXI :** Livraisons locales moyennes charges
- **AGENCEDEVOYAGES :** Livraisons inter-villes

#### **Gestion :**
- Zones de couverture définies
- Capacités (poids, dimensions)
- Statuts : ENCOURSE, LIBRE, INDISPONIBLE
- Évaluations performance
- Assignation automatique selon critères

### 5.3 Tracking et QR Codes

#### **Génération QR Codes :**
- Code unique par package (PAC-YYYY-NNNN)
- Génération backend via endpoint GET sécurisé
- PDF téléchargeable vendeur avec infos complètes
- Expiration temporelle (24-48h après génération)

#### **Workflow Scan :**
- Endpoint : POST `/scan` avec packageCode + scannerId + scannerRole
- Validation autorisation selon étape et rôle
- Mise à jour automatique statuts
- Géolocalisation obligatoire pour traçabilité
- Prévention scans frauduleux et replay attacks

#### **Étapes Livraison :**
1. **Vendeur → Point relais initial** (dépôt)
2. **Point relais → Transporteur** (prise en charge)
3. **Transporteur → Point relais final** (livraison)
4. **Point relais → Acheteur** (remise finale)

### 5.4 Calcul Délais

#### **Facteurs :**
- Distance géographique
- Type transporteur sélectionné
- Historique performances
- Estimation automatique mise à jour temps réel

## 6. SYSTÈME PUBLICITAIRE

### 6.1 Promotion d'Annonces

#### **Types :**
- **Promotion :** Remontée en haut des résultats
- **Sponsorisation :** Affichage emplacements dédiés avec badge
- **Mise en avant :** Positions privilégiées page d'accueil

#### **Tarification Dynamique :**
- Prix variables selon catégorie, ville, saisonnalité
- Algorithme ajustement automatique selon demande
- Événements promotionnels avec tarifs réduits

### 6.2 Publicités Externes

#### **Emplacements :**
- **Hero Section :** Bannière principale (1200x400px)
- **Sidebar :** Bannières latérales (300x600px)
- **Between Results :** Publicités intégrées résultats

#### **Fonctionnalités :**
- Ciblage géographique et par catégorie
- Tracking impressions, clics, conversions
- Modération contenu obligatoire

### 6.3 Analytics

#### **Métriques :**
- Impressions, CTR, taux conversion
- ROI par campagne et emplacement
- Performances par vendeur/annonceur
- Revenus plateforme temps réel

## 7. ADMINISTRATION

### 7.1 Gestion Utilisateurs

#### **Fonctionnalités :**
- CRUD utilisateurs avec soft delete
- Attribution rôles multiples
- Activation/désactivation comptes
- Notifications comportement inapproprié
- Reset password administrateur

### 7.2 Modération

#### **Annonces :**
- Validation/suspension/suppression
- Filtrage avancé par catégories
- Traitement signalements
- Outils modération rapide

#### **Utilisateurs :**
- Suspension temporaire/définitive
- Historique actions modération
- Alertes comportements suspects

### 7.3 Monitoring

#### **Tableau de Bord :**
- KPI temps réel (utilisateurs actifs, transactions, revenus)
- Santé services (uptime, performances)
- Alertes incidents automatiques
- Métriques business par période

#### **Gestion Incidents :**
- Interface unifiée problèmes transversaux
- Coordination réponse multi-services
- Historique résolutions
- Escalade automatique

### 7.4 Configuration

#### **Paramètres Métier :**
- Taux commissions par catégorie
- Délais confirmations livraison
- Seuils alertes et limites
- Maintenance programmée

## 8. EXIGENCES NON FONCTIONNELLES

### 8.1 Performance

#### **Cibles :**
- Support 100 000 utilisateurs actifs simultanés
- Temps réponse API < 200ms (95e percentile)
- Traitement 1000 paiements/minute
- Disponibilité 99.9% (8h downtime/an max)

### 8.2 Sécurité

#### **Chiffrement :**
- HTTPS obligatoire (certificat SSL)
- Chiffrement données sensibles en base
- Hachage mots de passe (bcrypt/argon2)

#### **Authentification :**
- Double authentification (2FA) pour actions critiques
- Sessions sécurisées avec expiration
- Protection CSRF/XSS

#### **Anti-Fraude :**
- Détection tentatives paiement répétées
- Géolocalisation obligatoire scans QR
- Audit trails complets toutes actions

### 8.3 Scalabilité

#### **Infrastructure :**
- Auto-scaling horizontal services
- Load balancing avec health checks
- Cache Redis pour performances
- CDN pour médias statiques

#### **Base de Données :**
- Réplication master/slave
- Partitioning par tenant/région
- Backup automatisés

### 8.4 Localisation

#### **Langues :** Français (primaire), Anglais
#### **Monnaie :** FCFA uniquement
#### **Fuseau :** UTC+1 (Cameroun)

## 9. EDGE CASES ET GESTION D'ERREURS

### 9.1 Paiements

#### **Orange Money Indisponible :**
- File d'attente paiements + retry automatique
- Notification délais acheteurs
- Basculement MTN MoMo si configuré

#### **Webhooks Perdus :**
- Job vérification périodique via API Status
- Timeout configuré pour détection
- Réconciliation automatique

#### **Double Paiement :**
- Idempotence sur order_id
- Délai anti-double-clic frontend
- Annulation automatique doublons

### 9.2 Logistique

#### **Transporteur Indisponible :**
- Réassignation automatique
- Alertes après délai configurable
- Procédure escalade manuelle

#### **QR Code Endommagé :**
- Code alphanumérique backup
- Procédure validation manuelle
- Régénération si nécessaire

#### **Point Relais Fermé :**
- Redirection automatique plus proche
- Notification tous acteurs
- Compensation délais

### 9.3 Publicités

#### **Budget Épuisé Rapidement :**
- Lissage automatique sur période
- Alertes seuils configurables
- Pause intelligente campagnes

## 10. TESTS ET QUALITÉ

### 10.1 Stratégie Tests

#### **Escrow Sales (TDD/BDD) :**
- Tests Cucumber (Gherkin) pour acceptance
- Tests unitaires entités et use cases
- Tests intégration services externes

#### **Autres Services :**
- Tests fonctionnels endpoints critiques
- Tests charge sur APIs paiement
- Tests sécurité scans QR frauduleux

### 10.2 Fichiers Tests Fournis

#### **Features Cucumber Validées :**
- `add-to-cart.feature` : Gestion panier complet
- `create-order-from-cart.feature` : Workflow commandes
- `start-negotiation.feature` / `get-negotiation.feature` : Négociations
- `create-negotiation-coupon.feature` : Gestion coupons
- `start-conversation.feature` / `send-message.feature` : Messagerie
- `start-payment.feature` / `get-order.feature` : Paiements
- `get-my-orders.feature` / `get-my-sales.feature` : Historiques

#### **Couverture Tests :**
- 100% use cases critiques (paiement, commande, livraison)
- Edge cases principaux couverts
- Workflows end-to-end complets

### 10.3 Environnements

#### **Développement :**
- SQLite local + mocks services externes
- Simulateur Orange Money USSD
- Hot reload + debugging

#### **Staging :**
- PostgreSQL + vraies APIs (mode sandbox)
- Données de test réalistes
- Tests charge automatisés

#### **Production :**
- PostgreSQL + Redis cluster
- Monitoring 24/7 + alerting
- Backup automatiques

## 11. DÉPLOIEMENT ET DEVOPS

### 11.1 Infrastructure

#### **Conteneurisation :**
- Docker par microservice
- Docker Compose développement
- Kubernetes production

#### **Base de Données :**
- PostgreSQL 15+ (production)
- Migrations automatiques Prisma/Drizzle
- Backup quotidiens + rétention 30j

### 11.2 CI/CD

#### **Pipeline :**
1. Tests unitaires + linting
2. Tests intégration 
3. Build images Docker
4. Déploiement staging automatique
5. Tests end-to-end
6. Déploiement production manuel

#### **Monitoring :**
- Logs centralisés (ELK Stack)
- Métriques business (Grafana)
- Alerting multi-canal
- Health checks automatiques

## 12. PLANNING ET PRIORISATION

### 12.1 Approche Développement

#### **Stratégie Verticale :**
- Implémentation feature complète end-to-end
- Commits fonctionnels à chaque étape
- Validation métier continue
- Détection précoce défauts conception

### 12.2 Ordre d'Implémentation

#### **Phase 1 (MVP) :**
1. **Escrow Sales** : Cart, Orders, Negotiations complets
2. **Payment** : Orange Money + séquestre basique
3. **Logistics** : Points relais + QR codes essentiels

#### **Phase 2 (Stabilisation) :**
1. **Admin API** : Modération + monitoring basique
2. **Edge Cases** : Gestion erreurs robuste
3. **Sécurité** : Authentification renforcée

#### **Phase 3 (Optimisation) :**
1. **Ads** : Système publicitaire complet
2. **Analytics** : Métriques avancées
3. **Performance** : Optimisations + scalabilité

## 13. INTERFACES EXISTANTES (RÉFÉRENCE)

### 13.1 Panel Admin TypeScript

```typescript
// Interfaces actuelles (panel admin existant)
interface User {
    id: number; email: string; firstName: string; lastName: string;
    createdAt: string; roles: string[]; status: string;
}

interface Announcement {
    id: string; title: string; description: string; price: number;
    condition: string; location: string; city: string; status: string;
    district: string; brand: string; stockQuantity: number;
    userId: string; categoryId: string; viewCount: number;
    interactionCount: number; images: string[]; createdAt: string; updatedAt: string;
}

interface Transaction {
    id: string; announcementId: string; vendorId: number; buyerId: number;
    status: string; amount: number; startDate: string;
}

interface Delivery {
    id: string; transactionId: string; dropPoint: string;
    transporter: string; status: string; shipDate: string; estimatedArrival: string;
}

interface Payment {
    id: string; reference: string; amount: number;
    initiatedAt: string; receivedAt: string; status: string;
}
```

**Note :** Ces interfaces sont référence uniquement - la conception backend dicte la structure finale.

---

*Document consolidé v1.0.0 - Camfid Engineering Sarl - 2025*