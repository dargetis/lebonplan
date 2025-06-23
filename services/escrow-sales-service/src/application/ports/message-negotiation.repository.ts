import { MessageNegotiation } from '../../domain/entities/message-negotiation.entity';

export interface MessageNegotiationRepository {
    findById(id: string): Promise<MessageNegotiation | null>;
    findByMessageId(messageId: string): Promise<MessageNegotiation[]>;
    findByMessageIds(messageIds: string[]): Promise<MessageNegotiation[]>; // Batch method for performance
    findByNegotiationId(negotiationId: string): Promise<MessageNegotiation[]>;
    save(messageNegotiation: MessageNegotiation): Promise<MessageNegotiation>;
    delete(id: string): Promise<void>;
}