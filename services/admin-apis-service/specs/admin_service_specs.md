# Spécifications Fonctionnelles - Service Admin API v1.0.0

*Sources principales : Documents Panel Admin, Vitrine Administrateur commentaires, System Design & Decisions.md*

## EPIC : Gestion des Utilisateurs

### **Rôle** : Administrateur
**Besoin** : Gérer et modérer les utilisateurs pour garantir la sécurité de la plateforme  
**Critère d'acceptation** : Possibilité de consulter, activer/désactiver et notifier les utilisateurs sans les supprimer  
**Récit** : "Je consulte le profil de l'utilisateur john@example.com signalé pour comportement suspect, je le désactive temporairement et lui envoie une notification d'avertissement via le système"
*Référence : Documents Panel Admin - Point d'attention 5 Utilisateurs*

### **Rôle** : Administrateur
**Besoin** : Attribuer et gérer les rôles utilisateurs  
**Critère d'acceptation** : Chaque utilisateur peut avoir plusieurs rôles (acheteur, vendeur, transporteur, point relais)  
**Récit** : "J'attribue le rôle 'point_relais' à Mme Ngueme en plus de son rôle 'vendeur' - elle peut maintenant gérer les colis reçus via l'interface dédiée"
*Référence : Cahier des Charges - Section 7 Définir les rôles*

### **Rôle** : Administrateur
**Besoin** : Ajouter de nouveaux administrateurs avec un bouton dédié  
**Critère d'acceptation** : Un bouton "Ajout" en haut à droite permet de créer de nouveaux comptes administrateur  
**Récit** : "Je clique sur 'Ajout' dans la section Administrateurs, je saisis les infos de mon collègue Paul et je lui attribue les permissions de modération des annonces"
*Référence : Vitrine Administrateur commentaires - Point d'attention 5*

## EPIC : Modération des Annonces

### **Rôle** : Administrateur
**Besoin** : Modérer les annonces par catégories avec filtrage avancé  
**Critère d'acceptation** : Les annonces sont organisées par catégories/sous-catégories avec filtrage rapide par ville  
**Récit** : "Je filtre les annonces de la catégorie 'Électronique > Smartphones' à Douala, je vois 45 annonces en attente et je valide/suspends/supprime selon la conformité"
*Référence : Vitrine Administrateur commentaires - Point d'attention 1*

### **Rôle** : Administrateur
**Besoin** : Suspendre ou activer des annonces sans les supprimer  
**Critère d'acceptation** : Bouton Suspendre/Activer disponible à côté du bouton Supprimer sur chaque annonce  
**Récit** : "Je suspends temporairement l'annonce d'iPhone à prix suspect pour vérification supplémentaire, l'annonce disparaît des résultats mais reste dans le système"
*Référence : Vitrine Administrateur commentaires - Ajouter suspendre/activer*

### **Rôle** : Administrateur
**Besoin** : Traiter les signalements d'annonces et d'utilisateurs  
**Critère d'acceptation** : Interface dédiée pour consulter et traiter les signalements avec actions associées  
**Récit** : "Je reçois 3 signalements sur l'annonce ANN-2025-001 pour 'prix trop bas suspect', j'enquête et je suspends l'annonce en contactant le vendeur"
*Référence : Documents Panel Admin - Fonctionnalités Signalements*

## EPIC : Gestion de la Logistique

### **Rôle** : Administrateur
**Besoin** : Gérer les points de relais avec filtrage par ville et ajout d'emails  
**Critère d'acceptation** : CRUD complet des points de relais avec filtrage géographique et contacts multiples  
**Récit** : "Je filtre les points de relais de Yaoundé, j'ajoute l'email contact@boutique-akwa.cm au point de relais de Mme Fouda en plus de son numéro de téléphone"
*Référence : Vitrine Administrateur commentaires - Point d'attention 2*

### **Rôle** : Administrateur
**Besoin** : Gérer les transporteurs avec filtrage par ville et type  
**Critère d'acceptation** : Interface de gestion des transporteurs avec filtres par ville et type (MOTO/TAXI/AGENCE)  
**Récit** : "Je consulte les transporteurs type 'AGENCE' de Douala, je vois leurs performances logistiques et j'ajoute une nouvelle agence avec ses capacités de transport"
*Référence : Vitrine Administrateur commentaires - Filtrage transporteurs par villes*

### **Rôle** : Administrateur
**Besoin** : Visualiser et suivre toutes les étapes logistiques des livraisons  
**Critère d'acceptation** : Dashboard temps réel montrant tous les colis avec statuts détaillés et explicites  
**Récit** : "Sur mon tableau de bord logistique, je vois les statuts explicites : 15 colis 'Attente transport', 32 'En transit vers destination', 8 'Attente réception client' au lieu du générique 'En cours'"
*Référence : Vitrine Administrateur commentaires - Point d'attention 3*

## EPIC : Gestion des Transactions et Paiements

### **Rôle** : Administrateur
**Besoin** : Surveiller les transactions avec statuts explicites  
**Critère d'acceptation** : Les statuts de transaction sont clairs et distinguent les étapes de transport et réception  
**Récit** : "Je vois clairement qu'une transaction est en 'Attente transport' vs 'Attente réception client' pour identifier rapidement les blocages dans le processus"
*Référence : Vitrine Administrateur commentaires - Point d'attention 4*

### **Rôle** : Administrateur
**Besoin** : Gérer les paiements échoués avec export de données  
**Critère d'acceptation** : Alertes en cascade pour transactions échouées et export possible pour rapports mensuels  
**Récit** : "Je reçois une alerte pour 5 paiements échoués aujourd'hui, j'exporte les données de tous les échecs du mois pour analyse et amélioration du processus"
*Référence : Documents Panel Admin - Alerte cascade transactions échouées*

### **Rôle** : Administrateur
**Besoin** : Gérer les commissions prélevées sur les transactions  
**Critère d'acceptation** : Interface pour consulter et ajuster les taux de commission par catégorie ou vendeur  
**Récit** : "Je configure une commission de 8% pour les vendeurs VIP au lieu des 10% standard, et je vois en temps réel l'impact sur les revenus plateforme"
*Référence : Cahier des Charges - Commissions prélevées sur transactions*

## EPIC : Tableau de Bord et Statistiques

### **Rôle** : Administrateur
**Besoin** : Accéder à un tableau de bord pour visualiser les statistiques globales  
**Critère d'acceptation** : Dashboard temps réel avec KPI essentiels (utilisateurs, annonces, transactions, revenus)  
**Récit** : "Sur mon dashboard, je vois instantanément : 1250 utilisateurs actifs ce mois, 3450 annonces publiées, 450 transactions completées, 2.5M FCFA de revenus générés"
*Référence : Cahier des Charges - Section 8 Tableau de Bord Administrateur*

### **Rôle** : Administrateur
**Besoin** : Suivre les revenus publicitaires et les options payantes  
**Critère d'acceptation** : Tableau de bord dédié aux revenus avec répartition par source (promotions, sponsorisations, publicités)  
**Récit** : "Je vois que 60% de nos revenus viennent des promotions d'annonces, 25% des sponsorisations et 15% des publicités externes - j'ajuste la stratégie commerciale"
*Référence : Documents Panel Admin - Suivi chiffre d'affaires options payantes*

## EPIC : Administration Système

### **Rôle** : Administrateur
**Besoin** : Gérer l'authentification administrateur avec reset password  
**Critère d'acceptation** : Interface complète de gestion des comptes admin avec fonctionnalité de reset password  
**Récit** : "Mon collègue a oublié son mot de passe admin, je clique sur 'Reset Password' dans son profil et il reçoit un email pour redéfinir ses accès"
*Référence : Vitrine Administrateur commentaires - Point d'attention 6*

### **Rôle** : Administrateur
**Besoin** : Interface multilingue pour l'administration  
**Critère d'acceptation** : Le panel admin supporte le français et l'anglais selon les préférences utilisateur  
**Récit** : "Je bascule l'interface admin en anglais pour former mon collègue anglophone, tous les menus et libellés s'adaptent automatiquement"
*Référence : Cahier des Charges - Multilingue Français & Anglais*

## EPIC : Administration Métier

### **Rôle** : Administrateur
**Besoin** : Surveiller la santé globale de la plateforme en temps réel  
**Critère d'acceptation** : Un tableau de bord unifié agrège les données de tous les microservices  
**Récit** : "Sur mon dashboard principal, je vois en temps réel : 1250 utilisateurs connectés, 45 paiements en cours, 67 colis en transit, 12 incidents techniques - je peux identifier immédiatement les problèmes"
*Référence : Cahier des Charges - Surveillance globale plateforme*

### **Rôle** : Administrateur
**Besoin** : Gérer les incidents transversaux affectant plusieurs services  
**Critère d'acceptation** : Interface unifiée pour traiter les problèmes qui impactent plusieurs domaines métier  
**Récit** : "Quand Orange Money tombe en panne, je vois l'impact sur tous les services : 150 paiements bloqués, 45 payouts reportés, 30 commandes en attente - je coordonne la réponse globale"
*Référence : Edge Cases & Améliorations Techniques - Incidents transversaux*

### **Rôle** : Système Admin
**Besoin** : Utiliser les APIs existantes des autres services sans duplication  
**Critère d'acceptation** : Maximum de réutilisation des endpoints métier existants, création uniquement pour les besoins admin spécifiques  
**Récit** : "Pour consulter les utilisateurs, j'utilise directement l'API user-service existante, je ne crée un endpoint admin custom que pour les statistiques de modération avancées"
*Référence : System Design & Decisions.md - Admin service avec réutilisation*

### **Rôle** : Administrateur
**Besoin** : Configurer les paramètres métier globaux de la plateforme  
**Critère d'acceptation** : Interface pour ajuster les règles business sans redéploiement  
**Récit** : "Je modifie le délai de confirmation de livraison de 48h à 72h pour les week-ends, j'ajuste les taux de commission par catégorie et j'active le mode maintenance programmée"
*Référence : Documents Panel Admin - Configuration plateforme*