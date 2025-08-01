# Spécifications Fonctionnelles - Service Logistics v1.0.0

*Sources principales : System Design & Decisions.md, Cahier des Charges LeBonPlan, Notes réunion backend*

## EPIC : Gestion des Points de Relais

### **Rôle** : Acheteur
**Besoin** : Choisir un point de dépôt pour récupérer mon colis selon ma localisation  
**Critère d'acceptation** : Les points de relais disponibles sont proposés en fonction de la ville/quartier de l'acheteur  
**Récit** : "Lors de ma commande à Douala, le système me propose 5 points de relais dans mon quartier Akwa avec leurs adresses et horaires - je choisis la boutique la plus proche de chez moi"
*Référence : Cahier des Charges - Section 3.3 Gestion des Points de Dépôt*

### **Rôle** : Système Logistics
**Besoin** : Recevoir les commandes confirmées depuis escrow-sales via Kafka  
**Critère d'acceptation** : Chaque commande payée génère automatiquement un package avec code de suivi  
**Récit** : "Quand payment publie 'PaymentConfirmed', je reçois les détails de commande, je crée un package avec code unique PAC-2025-001 et je publie 'PackageCreated' pour notifier le vendeur"
*Référence : System Design & Decisions.md - Communication entre services*

### **Rôle** : Point de relais
**Besoin** : Confirmer la réception des colis en scannant les QR codes de manière sécurisée  
**Critère d'acceptation** : Le scan valide l'identité du scanneur et met à jour le statut uniquement si autorisé  
**Récit** : "Je scanne le QR code PAC-2025-001, le système vérifie que je suis bien le point de relais destinataire autorisé pour ce colis, confirme la réception et notifie l'acheteur"
*Référence : System Design & Decisions.md - QR Code scanning avec validation*

### **Rôle** : Administrateur
**Besoin** : Gérer le réseau de points de relais avec leurs capacités  
**Critère d'acceptation** : Chaque point de relais est enregistré avec ses coordonnées, capacités de stockage et représentant  
**Récit** : "J'enregistre la boutique de Mme Ngueme à Douala-Akwa avec une capacité de 50 colis max, coordonnées GPS précises et son numéro de contact - elle peut désormais recevoir des livraisons"
*Référence : System Design & Decisions.md - Tables relay_points*

## EPIC : Gestion des Transporteurs

### **Rôle** : Vendeur
**Besoin** : Déposer mon colis au point de relais avec un code de suivi  
**Critère d'acceptation** : Un PDF avec QR code est généré pour identification unique du colis  
**Récit** : "Après confirmation d'achat, je télécharge un PDF avec QR code PAC-2025-001, les infos de l'acheteur et l'adresse du point de relais - j'imprime et colle sur mon colis avant de le déposer"
*Référence : Cahier des Charges - Section 7 Gestion de la Logistique*

### **Rôle** : Transporteur
**Besoin** : Recevoir les notifications d'assignation de colis et mettre à jour les statuts  
**Critère d'acceptation** : Chaque assignation génère une notification et permet la mise à jour du statut de transport  
**Récit** : "Je reçois une notification qu'un colis PAC-2025-001 m'est assigné pour transport Douala→Yaoundé, je confirme la prise en charge et mets à jour le statut 'en transit' via l'app"
*Référence : Cahier des Charges - Section 7 Notifications Transporteur*

### **Rôle** : Système Logistics
**Besoin** : Optimiser l'attribution des transporteurs selon type et capacité  
**Critère d'acceptation** : Les colis sont assignés automatiquement selon la disponibilité, le type (MOTO/TAXI/AGENCE) et la capacité  
**Récit** : "Pour un colis de 15kg Douala→Yaoundé, j'assigne automatiquement une agence de voyage disponible plutôt qu'une moto-taxi qui a une capacité limitée à 5kg"
*Référence : System Design & Decisions.md - Tables transporters avec capacités*

## EPIC : Suivi et Traçabilité

### **Rôle** : Acheteur
**Besoin** : Suivre l'état de livraison de ma commande en temps réel  
**Critère d'acceptation** : Chaque étape de livraison est tracée avec timestamps et responsables  
**Récit** : "Je peux voir que mon colis est 'Déposé chez vendeur' hier 14h, 'Pris en charge transporteur' ce matin 9h, et 'En transit vers Yaoundé' depuis 11h avec estimation d'arrivée demain 15h"
*Référence : System Design & Decisions.md - Tables delivery_steps*

### **Rôle** : Administrateur
**Besoin** : Visualiser toutes les étapes logistiques pour surveiller les livraisons  
**Critère d'acceptation** : Un tableau de bord affiche en temps réel tous les colis en cours avec leurs statuts  
**Récit** : "Sur mon dashboard, je vois 150 colis en cours : 45 chez vendeurs, 67 en transit, 38 dans points de relais - je peux identifier les retards et contacter les transporteurs"
*Référence : Cahier des Charges - Section 3.4 Suivi des Transactions*

### **Rôle** : Système Logistics
**Besoin** : Générer et servir les QR codes de manière sécurisée  
**Critère d'acceptation** : Les QR codes sont générés côté backend et servis via endpoint GET avec validation  
**Récit** : "Quand un vendeur demande le QR code pour sa commande CMD-123, je génère une image QR unique, la stocke temporairement et la sers via /api/qr-codes/CMD-123.png avec expiration après 24h"
*Référence : System Design & Decisions.md - Génération QR Code backend*

## EPIC : Workflow de Livraison

### **Rôle** : Système Logistics
**Besoin** : Orchestrer automatiquement les étapes de livraison et publier les événements  
**Critère d'acceptation** : Chaque scan/action déclenche automatiquement la prochaine étape et notifie les services concernés  
**Récit** : "Quand le point de relais final scanne le QR code, je notifie l'acheteur, je publie 'DeliveryCompleted' vers payment pour déclencher le payout vendeur à J+2 et je mets à jour tous les statuts"
*Référence : Notes réunion backend - Workflow avec scan QR*

## EPIC : Sécurité QR Codes et Traçabilité

### **Rôle** : Système Logistics
**Besoin** : Valider l'autorisation de scan selon le rôle et l'étape de livraison  
**Critère d'acceptation** : Seuls les acteurs autorisés peuvent scanner un colis à chaque étape  
**Récit** : "Quand quelqu'un scanne le colis PAC-2025-001, je vérifie que son rôle (transporteur, point relais) correspond à l'étape actuelle - un acheteur ne peut pas scanner un colis encore chez le vendeur"
*Référence : System Design & Decisions.md - Endpoint avec code + scannerId + role*

### **Rôle** : Système Logistics  
**Besoin** : Prévenir les scans frauduleux et les tentatives de replay  
**Critère d'acceptation** : Chaque scan est unique et tracé avec géolocalisation pour éviter les fraudes  
**Récit** : "Je détecte qu'un même QR code est scanné par 2 transporteurs différents en même temps - je bloque le second scan, alerte la sécurité et demande validation manuelle"
*Référence : Edge Cases & Améliorations Techniques - Sécurité QR*

### **Rôle** : Système Logistics
**Besoin** : Sécuriser la génération et la distribution des QR codes  
**Critère d'acceptation** : Les QR codes sont uniques, non prédictibles et expirent automatiquement  
**Récit** : "Je génère un QR code avec signature cryptographique unique pour chaque package, valide 48h maximum - si scanné après expiration, je demande une nouvelle génération"
*Référence : System Design & Decisions.md - Génération QR Code backend sécurisée*

### **Rôle** : Transporteur
**Besoin** : Prouver la prise en charge légitime des colis via scan sécurisé  
**Critère d'acceptation** : Le scan transporteur inclut validation d'identité et géolocalisation  
**Récit** : "Quand je scanne pour prendre en charge le colis, le système vérifie mon statut transporteur actif, ma zone d'autorisation géographique et enregistre ma position GPS exacte"
*Référence : Edge Cases & Améliorations Techniques - Validation transporteur*

### **Rôle** : Système Logistics
**Besoin** : Calculer automatiquement les délais de livraison estimés  
**Critère d'acceptation** : Les estimations sont basées sur la distance, le type de transporteur et l'historique  
**Récit** : "Pour un colis Douala→Bafoussam par agence de voyage, je calcule automatiquement 2-3 jours en me basant sur la distance de 280km et les performances moyennes des agences partenaires"
*Référence : System Design & Decisions.md - estimatedEnd calculé depuis steps*