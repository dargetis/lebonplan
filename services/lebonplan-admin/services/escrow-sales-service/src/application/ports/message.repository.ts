import { Message } from '../../domain/entities/message.entity';

export interface PaginationOptions {
    limit: number;
    cursor?: string; // cursor-based pagination (message ID)
}

export interface PaginatedMessages {
    messages: Message[];
    hasMore: boolean;
    nextCursor?: string;
    totalCount: number;
}

export interface MessageRepository {
    findById(messageId: string): Promise<Message | null>;
    findByNegotiationId(
        negotiationId: string,
        options: PaginationOptions
    ): Promise<PaginatedMessages>;
    findByConversationId(
        conversationId: string,
        options: PaginationOptions
    ): Promise<PaginatedMessages>;
    save(message: Message): Promise<Message>;
    countByNegotiationId(negotiationId: string): Promise<number>;
}