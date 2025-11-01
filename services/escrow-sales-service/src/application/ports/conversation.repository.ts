import { Conversation } from '../../domain/entities/conversation.entity';

export interface ConversationRepository {
    findById(conversationId: string): Promise<Conversation | null>;
    findByParticipants(buyerId: string, sellerId: string): Promise<Conversation | null>;
    findByUserId(userId: string, includeArchived: boolean, limit: number, offset: number): Promise<Conversation[]>;
    countByUserId(userId: string, includeArchived: boolean): Promise<number>;
    save(conversation: Conversation): Promise<Conversation>;
    delete(conversationId: string): Promise<void>;
}