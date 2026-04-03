import { Escrow } from '../../domain/entities/escrow.entity';

export interface EscrowRepository {
    /**
     * Trouve un escrow par son ID
     */
    findById(escrowId: string): Promise<Escrow | null>;

    /**
     * Trouve un escrow par orderId et sellerId (contrainte unique)
     */
    findByOrderAndSeller(orderId: string, sellerId: string): Promise<Escrow | null>;

    /**
     * Trouve tous les escrows d'une commande
     */
    findByOrderId(orderId: string): Promise<Escrow[]>;

    /**
     * Trouve tous les escrows d'un acheteur
     */
    findByBuyerId(buyerId: string): Promise<Escrow[]>;

    /**
     * Trouve tous les escrows d'un vendeur
     */
    findBySellerId(sellerId: string): Promise<Escrow[]>;

    /**
     * Trouve les escrows en revue depuis avant la date de cutoff.
     */
    findUnderReviewBefore(cutoff: Date): Promise<Escrow[]>;

    /**
     * Trouve tous les escrows impliquant un utilisateur (acheteur ou vendeur)
     */
    findByParticipant(userId: string): Promise<Escrow[]>;

    /**
     * Sauvegarde un escrow (création ou mise à jour)
     */
    save(escrow: Escrow): Promise<Escrow>;

    /**
     * Met à jour un escrow existant
     */
    update(escrow: Escrow): Promise<Escrow>;

    /**
     * Vérifie l'existence d'un escrow pour une combinaison order/seller
     */
    existsByOrderAndSeller(orderId: string, sellerId: string): Promise<boolean>;

    /**
     * Compte le nombre d'escrows par statut pour un utilisateur
     */
    countByUserAndStatus(userId: string, status: string, role: 'buyer' | 'seller'): Promise<number>;
}
