# Spécifications Fonctionnelles - Service Ads v1.0.0

*Sources principales : Cahier des Charges LeBonPlan, Documents Panel Admin, Spécifications Fonctionnelles*

## EPIC : Promotion d'Annonces

### **Rôle** : Vendeur
**Besoin** : Payer pour remonter mon annonce en haut de la liste  
**Critère d'acceptation** : L'annonce promue apparaît dans les premiers résultats de recherche pour la durée payée  
**Récit** : "Je paie 2000 FCFA pour que mon iPhone 12 apparaisse en top 3 des résultats pendant 7 jours dans la catégorie Téléphones à Douala - mes vues augmentent de 300%"
*Référence : Cahier des Charges - Section 7 Monétisation et Publicité*

### **Rôle** : Vendeur
**Besoin** : Sponsoriser mon annonce pour la rendre plus visible  
**Critère d'acceptation** : L'annonce sponsorisée est marquée comme "Sponsorisé" et apparaît dans des emplacements dédiés  
**Récit** : "Je paie 5000 FCFA pour sponsoriser ma voiture pendant 2 semaines - elle apparaît dans la section 'Annonces Sponsorisées' de la page d'accueil avec un badge spécial"
*Référence : Cahier des Charges - Section 7 Sponsorisation*

### **Rôle** : Système Ads
**Besoin** : Calculer dynamiquement les prix selon la demande et la période  
**Critère d'acceptation** : Les tarifs varient automatiquement selon la catégorie, la ville et la saisonnalité  
**Récit** : "En période de rentrée scolaire, les prix de promotion pour la catégorie 'Livres & Fournitures' augmentent automatiquement de 50% à Douala et Yaoundé où la demande est forte"
*Référence : Notes réunion backend - Algorithme de prix basé sur la période*

### **Rôle** : Système Ads
**Besoin** : Traiter les paiements de promotions via Kafka avec payment-service  
**Critère d'acceptation** : Les achats de promotion déclenchent automatiquement le processus de paiement  
**Récit** : "Quand un vendeur valide une promotion à 3000 FCFA, je publie 'AdPaymentRequested' vers payment-service avec les détails, puis j'active la promotion dès réception de 'PaymentConfirmed'"
*Référence : System Design & Decisions.md - Communication Kafka ads-payment*

### **Rôle** : Système Ads
**Besoin** : Publier les événements de performance publicitaire vers les autres services  
**Critère d'acceptation** : Les statistiques d'engagement sont partagées pour améliorer les recommandations  
**Récit** : "Je publie 'AdPerformanceUpdated' toutes les heures avec les CTR par catégorie et ville - announce-service peut ainsi recommander les meilleures stratégies promo aux vendeurs"
*Référence : System Design & Decisions.md - Partage données performance*

## EPIC : Publicités Externes

### **Rôle** : Annonceur externe
**Besoin** : Acheter des espaces publicitaires sur la plateforme  
**Critère d'acceptation** : Les bannières publicitaires sont affichées selon les emplacements et ciblages définis  
**Récit** : "Orange Cameroun achète un espace Hero Section pendant 1 mois pour promouvoir ses forfaits - la bannière s'affiche à 10000 utilisateurs/jour avec tracking des clics"
*Référence : Cahier des Charges - Section 7 Publicités - Hero Section*

### **Rôle** : Administrateur
**Besoin** : Gérer les espaces publicitaires et leurs tarifications  
**Critère d'acceptation** : Chaque emplacement publicitaire a ses dimensions, tarifs et critères de ciblage  
**Récit** : "Je configure l'espace Hero Section (1200x400px) à 100000 FCFA/mois avec ciblage par ville, et l'espace sidebar (300x600px) à 50000 FCFA/mois avec ciblage par catégorie"
*Référence : Documents Panel Admin - Fonctionnalités Publicités*

## EPIC : Événements Promotionnels

### **Rôle** : Administrateur
**Besoin** : Créer des campagnes promotionnelles temporaires  
**Critère d'acceptation** : Les vendeurs peuvent participer aux événements avec des tarifs réduits  
**Récit** : "Je lance un 'Black Friday LeBonPlan' du 24-29 novembre avec -50% sur les promotions d'annonces - 500 vendeurs participent et génèrent 2M FCFA de CA supplémentaire"
*Référence : Notes réunion backend - Promotion générale black friday*

### **Rôle** : Vendeur
**Besoin** : Participer à des événements promotionnels avec prix réduits  
**Critère d'acceptation** : Pendant les événements, les tarifs de promotion sont automatiquement réduits  
**Récit** : "Pendant la semaine 'Spécial Rentrée', je peux promouvoir mes articles de la catégorie Livres pour seulement 500 FCFA au lieu de 1000 FCFA habituels"
*Référence : Cahier des Charges - Pack avec prix réduit*

## EPIC : Analytics et Revenus

### **Rôle** : Administrateur
**Besoin** : Suivre le chiffre d'affaires généré par les options payantes  
**Critère d'acceptation** : Un tableau de bord affiche en temps réel les revenus publicitaires et commissions  
**Récit** : "Sur mon dashboard, je vois qu'on a généré 150000 FCFA cette semaine : 80000 FCFA en promotions d'annonces, 50000 FCFA en sponsorisations et 20000 FCFA en publicités externes"
*Référence : Cahier des Charges - Section 8 Tableau de Bord Administrateur*

### **Rôle** : Vendeur
**Besoin** : Voir les statistiques de performance de mes annonces promues  
**Critère d'acceptation** : Chaque promotion affiche les impressions, clics et conversions générées  
**Récit** : "Ma promotion de voiture a généré 5000 impressions, 200 clics et 15 contacts en 7 jours - je vois le ROI de mes 3000 FCFA investis"
*Référence : Documents Panel Admin - Interface Ad avec impressions*

### **Rôle** : Système Ads
**Besoin** : Tracker précisément les performances publicitaires  
**Critère d'acceptation** : Chaque affichage, clic et conversion est comptabilisé et rapporté en temps réel  
**Récit** : "Je comptabilise chaque impression de bannière, chaque clic sur annonce promue et chaque conversion en contact vendeur pour fournir des statistiques précises aux annonceurs"
*Référence : Documents Panel Admin - Champ impressions dans Interface Ad*

## EPIC : Gestion des Campagnes

### **Rôle** : Système Ads
**Besoin** : Gérer automatiquement le cycle de vie des campagnes publicitaires  
**Critère d'acceptation** : Les campagnes s'activent/désactivent automatiquement selon leurs dates et budgets  
**Récit** : "Une campagne programmée du 1er au 15 décembre s'active automatiquement, consomme son budget quotidien de 5000 FCFA et se désactive automatiquement à épuisement ou fin de période"
*Référence : Documents Panel Admin - Interface Ad avec durée et montant*

### **Rôle** : Administrateur
**Besoin** : Modérer et valider les contenus publicitaires  
**Critère d'acceptation** : Toute publicité externe doit être approuvée avant diffusion  
**Récit** : "Je reçois une demande de publicité pour un concert, je vérifie que le contenu respecte nos CGU, j'approuve et la campagne se lance automatiquement selon la programmation"
*Référence : Notes réunion backend - Pub externe décorrélée de la plateforme*