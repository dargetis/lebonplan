# Spécifications Fonctionnelles - Service Payment v1.0.0

*Sources principales : System Design & Decisions.md, Cahier des Charges LeBonPlan, Orange Money WebPay Dev API*

## EPIC : Gestion des Paiements Acheteurs

### **Rôle** : Acheteur
**Besoin** : Payer directement via la plateforme pour sécuriser la transaction  
**Critère d'acceptation** : Le paiement est débité automatiquement via Orange Money/MTN MoMo et retenu en séquestre  
**Récit** : "Après avoir confirmé ma commande de 15000 FCFA, je saisis mon numéro Orange Money et le paiement est immédiatement débité de mon compte - l'argent est sécurisé jusqu'à ce que je confirme la réception de mon article"
*Référence : Cahier des Charges - Section 3.2 Paiements et Séquestre*

### **Rôle** : Système Payment
**Besoin** : Enregistrer et traiter les requêtes de paiement du service de ventes  
**Critère d'acceptation** : Chaque demande de paiement génère un enregistrement avec statut PENDING et déclenche l'API Orange Money  
**Récit** : "Quand le service escrow-sales m'envoie une demande de paiement pour la commande CMD-123, je crée un payment avec un orderId, j'appelle l'API Orange Money et je retourne le payment_url pour rediriger l'acheteur"
*Référence : System Design & Decisions.md - Tables payments*

### **Rôle** : Système Payment  
**Besoin** : Écouter les webhooks Orange Money pour mettre à jour le statut des paiements  
**Critère d'acceptation** : Chaque notification webhook met à jour automatiquement le statut (CONFIRMED/FAILED/CANCELLED)  
**Récit** : "Quand Orange Money m'envoie une notification de confirmation avec le notif_token, je vérifie l'authenticité, je change le statut en CONFIRMED et je publie un événement Kafka pour notifier escrow-sales que le paiement est validé"
*Référence : Orange Money WebPay Dev API - Section 3.3 Transaction Notification*

### **Rôle** : Système Payment
**Besoin** : Écouter les demandes de paiement via Kafka depuis escrow-sales  
**Critère d'acceptation** : Chaque événement de commande déclenche automatiquement une session de paiement  
**Récit** : "Quand escrow-sales publie un événement 'OrderCreated', je reçois les détails de commande, je crée une session Orange Money et je publie l'événement 'PaymentRequested' avec l'URL de paiement"
*Référence : System Design & Decisions.md - Communication Kafka*

## EPIC : Gestion des Retraits Vendeurs

### **Rôle** : Vendeur
**Besoin** : Recevoir le paiement une fois que l'acheteur confirme la réception  
**Critère d'acceptation** : Les fonds sont automatiquement libérés du séquestre vers le compte du vendeur  
**Récit** : "Deux jours après que l'acheteur ait confirmé la réception de son article, je reçois automatiquement 13500 FCFA sur mon compte Orange Money (15000 FCFA moins 10% de commission plateforme)"
*Référence : Cahier des Charges - Section 2.2 Processus de Vente et Achat*

### **Rôle** : Système Payment
**Besoin** : Exécuter les retraits planifiés depuis le service logistics  
**Critère d'acceptation** : Les payouts sont programmés et exécutés automatiquement selon les délais configurés  
**Récit** : "Quand logistics publie l'événement 'DeliveryConfirmed', je programme automatiquement le payout vendeur à J+2, puis j'exécute le retrait et publie 'PayoutCompleted' avec le montant après commission"
*Référence : System Design & Decisions.md - Fonctionnalités Retraits/Payouts*

### **Rôle** : Système Payment
**Besoin** : Permettre l'annulation des retraits via événements Kafka  
**Critère d'acceptation** : Un payout planifié peut être annulé avant exécution suite à un événement de litige  
**Récit** : "Si logistics publie 'DeliveryDisputed', j'annule automatiquement le payout prévu pour le vendeur et je publie 'RefundRequested' pour initier un remboursement vers l'acheteur"
*Référence : System Design & Decisions.md - Justification des payouts planifiés*

## EPIC : Sécurité des Paiements

### **Rôle** : Système Payment
**Besoin** : Valider l'authenticité des webhooks Orange Money  
**Critère d'acceptation** : Seuls les webhooks authentiques sont traités pour éviter les fraudes  
**Récit** : "Quand je reçois un webhook, je vérifie que le notif_token correspond exactement à celui généré lors de la création du paiement - si non conforme, je rejette et alerte la sécurité"
*Référence : Orange Money WebPay Dev API - Validation notif_token*

### **Rôle** : Système Payment
**Besoin** : Prévenir les tentatives de paiement frauduleuses  
**Critère d'acceptation** : Les tentatives répétées ou suspectes sont bloquées automatiquement  
**Récit** : "Si un même utilisateur tente 5 paiements échoués en 10 minutes, je bloque temporairement ses tentatives et notifie l'équipe sécurité via Kafka"
*Référence : Edge Cases & Améliorations Techniques - Anti-fraude*

### **Rôle** : Système Payment
**Besoin** : Sécuriser les remboursements pour éviter les détournements  
**Critère d'acceptation** : Les remboursements ne peuvent se faire que vers le compte source original  
**Récit** : "Pour tout remboursement, je vérifie que le numéro de téléphone de destination correspond exactement à celui utilisé lors du paiement initial"
*Référence : Edge Cases & Améliorations Techniques - Remboursements*

## EPIC : Intégration APIs de Paiement

### **Rôle** : Système Payment
**Besoin** : Gérer l'authentification et les tokens d'accès Orange Money  
**Critère d'acceptation** : Les access_tokens sont automatiquement renouvelés avant expiration (60 minutes)  
**Récit** : "Je maintiens un pool d'access_tokens valides pour les appels API Orange Money et je les renouvelle automatiquement 5 minutes avant expiration pour éviter les interruptions de service"
*Référence : Orange Money WebPay Dev API - Section 2 Get your Access token*

### **Rôle** : Système Payment
**Besoin** : Supporter différents moyens de paiement mobile  
**Critère d'acceptation** : Orange Money et MTN MoMo sont supportés avec détection automatique de l'opérateur  
**Récit** : "Quand un acheteur saisit un numéro commençant par 655, je route automatiquement vers l'API MTN MoMo, sinon vers Orange Money - les deux processus de paiement restent transparents pour l'utilisateur"
*Référence : Cahier des Charges - Section 3.2 Orange Money et MTN MoMo*