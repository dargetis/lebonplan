import { Negotiation } from '../../domain/entities/negotiation.entity';

export interface NegotiationRepository {
    findById(negotiationId: string): Promise<Negotiation | null>;
    findByAnnounceAndBuyer(announceId: string, buyerId: string): Promise<Negotiation | null>;
    findByUserId(userId: string): Promise<Negotiation[]>; // Toutes les négociations d'un user (buyer ou seller)
    findByConversationId(conversationId: string): Promise<Negotiation[]>; // Toutes les négociations d'une conversation
    save(negotiation: Negotiation): Promise<Negotiation>;
    delete(negotiationId: string): Promise<void>;
}