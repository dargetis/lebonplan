# Règles Métier et Cas d'Utilisation - Service de Vente avec Séquestre

## Introduction
Ce document décrit les règles métier et les cas d'utilisation du service de vente avec séquestre basé sur une architecture Clean Code et DDD (Domain-Driven Design). Le service gère les paniers d'achat, les négociations, les coupons de réduction, et les commandes avec séquestre.

---

## Règles Métier

### Panier d'Achat
1. **Ajout d'un article au panier** :
   - L'annonce doit être disponible.
   - L'utilisateur ne peut pas ajouter ses propres annonces (auto-achat interdit).
   - Si un coupon est fourni, il doit être valide, actif, appartenir à l'utilisateur, et correspondre à l'annonce.

2. **Suppression d'un article du panier** :
   - L'article doit exister dans le panier.
   - Le panier mis à jour doit être sauvegardé après suppression.

3. **Consultation du panier** :
   - Si aucun panier n'existe pour l'utilisateur, un panier vide est retourné.

### Négociations
1. **Démarrage d'une négociation** :
   - L'annonce doit être disponible.
   - L'utilisateur ne peut pas négocier avec lui-même (auto-négociation interdite).
   - Une seule négociation active est autorisée par annonce et utilisateur.

2. **Consultation des négociations** :
   - Les négociations sont enrichies avec des informations sur l'annonce et les participants.

3. **Consultation d'une négociation spécifique** :
   - La négociation doit exister.
   - L'utilisateur doit être un participant de la négociation.

### Coupons de Réduction
1. **Création d'un coupon** :
   - La négociation doit exister et être valide.
   - Le prix final doit être inférieur au prix original de l'annonce.

2. **Consultation d'un coupon** :
   - La négociation doit exister.
   - L'utilisateur doit être un participant de la négociation.

### Messages
1. **Envoi d'un message** :
   - La négociation doit exister.
   - Le message doit être sauvegardé et un événement Kafka doit être publié.

2. **Consultation des messages** :
   - Les messages doivent être paginés et enrichis avec des informations sur l'expéditeur et le type.

---

## Cas d'Utilisation

### Panier d'Achat
1. **AddToCartUseCase** :
   - Ajoute un article au panier.
   - Valide l'annonce et le coupon.
   - Publie un événement Kafka après ajout.

2. **RemoveCartItemUseCase** :
   - Supprime un article du panier.
   - Publie un événement Kafka après suppression.

3. **GetCartUseCase** :
   - Récupère le panier d'un utilisateur.
   - Retourne un panier vide si aucun panier n'existe.

### Négociations
1. **StartNegotiationUseCase** :
   - Démarre une négociation pour une annonce.
   - Valide l'annonce et vérifie les règles métier.

2. **GetNegotiationUseCase** :
   - Récupère les détails d'une négociation spécifique.

3. **GetUserNegotiationsUseCase** :
   - Récupère toutes les négociations d'un utilisateur.

4. **GetNegotiationCouponUseCase** :
   - Récupère les détails d'un coupon lié à une négociation.

### Coupons de Réduction
1. **CreateNegotiationCouponUseCase** :
   - Crée un coupon pour une négociation.
   - Valide la négociation et publie un événement Kafka.

### Messages
1. **SendMessageUseCase** :
   - Envoie un message dans une négociation.
   - Publie un événement Kafka après envoi.

2. **GetMessagesUseCase** :
   - Récupère les messages d'une négociation avec pagination.

---

## Architecture
- **Clean Architecture** :
  - Séparation des couches (Application, Domaine, Infrastructure).
  - Utilisation du pattern Use Case pour encapsuler la logique métier.

- **Event-Driven** :
  - Publication d'événements Kafka pour les actions importantes.

- **Repository Pattern** :
  - Abstraction des interactions avec la base de données via des repositories.

---

## Conclusion
Ce service implémente des règles métier strictes pour garantir la cohérence des données et la conformité aux exigences fonctionnelles. Les cas d'utilisation sont conçus pour être réutilisables et testables, facilitant ainsi l'évolution du système.