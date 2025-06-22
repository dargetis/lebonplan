import { Injectable } from '@nestjs/common';
import { PrismaClient, MessageType } from '../../../generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { Message } from '../../domain/entities/message.entity';
import { MessageRepository, PaginationOptions, PaginatedMessages } from '../../application/ports/message.repository';

@Injectable()
export class PrismaMessageRepository implements MessageRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findById(messageId: string): Promise<Message | null> {
        try {
            this.logger.debug('Finding message by ID', { messageId });

            const messageData = await this.prisma.message.findUnique({
                where: { id: messageId }
            });

            if (!messageData) {
                this.logger.debug('Message not found', { messageId });
                return null;
            }

            return this.mapToDomain(messageData);

        } catch (error) {
            this.logger.error('Error finding message by ID', error as Error, { messageId });
            throw error;
        }
    }

    async findByNegotiationId(
        negotiationId: string,
        options: PaginationOptions
    ): Promise<PaginatedMessages> {
        try {
            this.logger.debug('Finding messages by negotiation ID via MessageNegotiation', {
                negotiationId,
                limit: options.limit,
                cursor: options.cursor
            });

            // Use MessageNegotiation association table to find messages
            const where: any = {
                messageNegotiations: {
                    some: {
                        negotiationId: negotiationId
                    }
                }
            };

            if (options.cursor) {
                where.id = {
                    lt: options.cursor // Messages plus anciens que le cursor
                };
            }

            // Récupérer les messages (limit + 1 pour savoir s'il y en a plus)
            const messages = await this.prisma.message.findMany({
                where,
                orderBy: { createdAt: 'desc' }, // Plus récents en premier
                take: options.limit + 1
            });

            // Vérifier s'il y a plus de messages
            const hasMore = messages.length > options.limit;
            const actualMessages = hasMore ? messages.slice(0, -1) : messages;

            // Définir le prochain cursor
            const nextCursor = hasMore && actualMessages.length > 0
                ? actualMessages[actualMessages.length - 1].id
                : undefined;

            // Compter le total
            const totalCount = await this.countByNegotiationId(negotiationId);

            const result: PaginatedMessages = {
                messages: actualMessages.map(msg => this.mapToDomain(msg)),
                hasMore,
                nextCursor,
                totalCount
            };

            this.logger.debug('Messages found by negotiation ID', {
                negotiationId,
                count: actualMessages.length,
                hasMore,
                totalCount
            });

            return result;

        } catch (error) {
            this.logger.error('Error finding messages by negotiation ID', error as Error, {
                negotiationId,
                options
            });
            throw error;
        }
    }

    async findByConversationId(
        conversationId: string,
        options: PaginationOptions
    ): Promise<PaginatedMessages> {
        try {
            this.logger.debug('Finding messages by conversation ID', {
                conversationId,
                limit: options.limit,
                cursor: options.cursor
            });

            // Direct query on conversation_id
            const where: any = { conversationId };

            if (options.cursor) {
                where.id = {
                    lt: options.cursor // Messages plus anciens que le cursor
                };
            }

            // Récupérer les messages avec le limit + 1 pour savoir s'il y en a plus
            const actualLimit = options.limit + 1;

            const [messages, totalCount] = await Promise.all([
                this.prisma.message.findMany({
                    where,
                    orderBy: { createdAt: 'desc' },
                    take: actualLimit
                }),
                this.prisma.message.count({ where: { conversationId } })
            ]);

            // Déterminer s'il y a plus de messages
            const hasMore = messages.length > options.limit;
            const actualMessages = hasMore ? messages.slice(0, -1) : messages;
            const nextCursor = hasMore ? actualMessages[actualMessages.length - 1]?.id : undefined;

            const result: PaginatedMessages = {
                messages: actualMessages.map(msg => this.mapToDomain(msg)),
                hasMore,
                nextCursor,
                totalCount
            };

            this.logger.debug('Messages found by conversation ID', {
                conversationId,
                count: actualMessages.length,
                hasMore,
                totalCount
            });

            return result;

        } catch (error) {
            this.logger.error('Error finding messages by conversation ID', error as Error, {
                conversationId,
                options
            });
            throw error;
        }
    }

    async save(message: Message): Promise<Message> {
        try {
            this.logger.debug('Saving message', {
                messageId: message.id,
                conversationId: message.conversationId,
                senderId: message.senderId,
                type: message.type
            });

            const savedMessage = await this.prisma.message.create({
                data: {
                    id: message.id,
                    conversationId: message.conversationId,
                    senderId: message.senderId,
                    content: message.content,
                    type: message.type as MessageType,
                    createdAt: message.createdAt
                }
            });

            const result = this.mapToDomain(savedMessage);

            this.logger.info('Message saved successfully', {
                messageId: result.id,
                conversationId: result.conversationId,
                senderId: result.senderId
            });

            return result;

        } catch (error) {
            this.logger.error('Error saving message', error as Error, {
                messageId: message.id,
                conversationId: message.conversationId
            });
            throw error;
        }
    }

    async countByNegotiationId(negotiationId: string): Promise<number> {
        try {
            const count = await this.prisma.message.count({
                where: {
                    messageNegotiations: {
                        some: {
                            negotiationId: negotiationId
                        }
                    }
                }
            });

            this.logger.debug('Message count for negotiation', {
                negotiationId,
                count
            });

            return count;

        } catch (error) {
            this.logger.error('Error counting messages', error as Error, { negotiationId });
            throw error;
        }
    }

    // Méthode utilitaire de mapping
    private mapToDomain(messageData: any): Message {
        return new Message(
            messageData.id,
            messageData.conversationId,
            messageData.senderId,
            messageData.message,
            messageData.type,
            messageData.createdAt
        );
    }
}