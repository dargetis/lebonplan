import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { Conversation } from '../../domain/entities/conversation.entity';
import { ConversationRepository } from '../../application/ports/conversation.repository';

@Injectable()
export class PrismaConversationRepository implements ConversationRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findById(conversationId: string): Promise<Conversation | null> {
        try {
            this.logger.debug('Finding conversation by ID', { conversationId });

            const conversationData = await this.prisma.conversation.findUnique({
                where: { id: conversationId }
            });

            if (!conversationData) {
                this.logger.debug('Conversation not found', { conversationId });
                return null;
            }

            const conversation = this.mapToDomain(conversationData);

            this.logger.debug('Conversation found', {
                conversationId: conversation.id,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId,
                isArchived: conversation.isArchived
            });

            return conversation;

        } catch (error) {
            this.logger.error('Error finding conversation by ID', error as Error, { conversationId });
            throw error;
        }
    }

    async findByParticipants(buyerId: string, sellerId: string): Promise<Conversation | null> {
        try {
            this.logger.debug('Finding conversation by participants', { buyerId, sellerId });

            const conversationData = await this.prisma.conversation.findUnique({
                where: {
                    buyerId_sellerId: {
                        buyerId,
                        sellerId
                    }
                }
            });

            if (!conversationData) {
                this.logger.debug('Conversation not found for participants', { buyerId, sellerId });
                return null;
            }

            const conversation = this.mapToDomain(conversationData);

            this.logger.debug('Conversation found for participants', {
                conversationId: conversation.id,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId
            });

            return conversation;

        } catch (error) {
            this.logger.error('Error finding conversation by participants', error as Error, {
                buyerId,
                sellerId
            });
            throw error;
        }
    }

    async findByUserId(userId: string, includeArchived: boolean = false, limit: number = 20, offset: number = 0): Promise<Conversation[]> {
        try {
            this.logger.debug('Finding conversations for user', { userId, includeArchived, limit, offset });

            let whereClause: any;

            if (!includeArchived) {
                // Pour les conversations non archivées, on veut les conversations où :
                // - L'utilisateur est buyer ET n'a pas archivé OU
                // - L'utilisateur est seller ET n'a pas archivé
                whereClause = {
                    OR: [
                        {
                            AND: [
                                { buyerId: userId },
                                { archivedByBuyer: false }
                            ]
                        },
                        {
                            AND: [
                                { sellerId: userId },
                                { archivedBySeller: false }
                            ]
                        }
                    ]
                };
            } else {
                // Pour toutes les conversations (incluant archivées)
                whereClause = {
                    OR: [
                        { buyerId: userId },
                        { sellerId: userId }
                    ]
                };
            }

            this.logger.debug('Executing query with whereClause', {
                userId,
                whereClause: JSON.stringify(whereClause, null, 2),
                includeArchived,
                limit,
                offset
            });

            const conversationsData = await this.prisma.conversation.findMany({
                where: whereClause,
                orderBy: { updatedAt: 'desc' },
                take: limit,
                skip: offset
            });


            this.logger.debug('Raw conversations data from database', {
                userId,
                rawCount: conversationsData.length,
                rawData: conversationsData.map(c => ({
                    id: c.id,
                    buyerId: c.buyerId,
                    sellerId: c.sellerId,
                    archivedByBuyer: c.archivedByBuyer,
                    archivedBySeller: c.archivedBySeller
                }))
            });

            const conversations = conversationsData.map(data => this.mapToDomain(data));

            this.logger.debug('Conversations found for user', {
                userId,
                count: conversations.length,
                includeArchived
            });

            return conversations;

        } catch (error) {
            this.logger.error('Error finding conversations for user', error as Error, { userId });
            throw error;
        }
    }

    async countByUserId(userId: string, includeArchived: boolean = false): Promise<number> {
        try {
            this.logger.debug('Counting conversations for user', { userId, includeArchived });

            let whereClause: any;

            if (!includeArchived) {
                // Pour les conversations non archivées, on veut les conversations où :
                // - L'utilisateur est buyer ET n'a pas archivé OU
                // - L'utilisateur est seller ET n'a pas archivé
                whereClause = {
                    OR: [
                        {
                            AND: [
                                { buyerId: userId },
                                { archivedByBuyer: false }
                            ]
                        },
                        {
                            AND: [
                                { sellerId: userId },
                                { archivedBySeller: false }
                            ]
                        }
                    ]
                };
            } else {
                // Pour toutes les conversations (incluant archivées)
                whereClause = {
                    OR: [
                        { buyerId: userId },
                        { sellerId: userId }
                    ]
                };
            }

            const count = await this.prisma.conversation.count({
                where: whereClause
            });

            this.logger.debug('Conversations count for user', {
                userId,
                count,
                includeArchived
            });

            return count;

        } catch (error) {
            this.logger.error('Error counting conversations for user', error as Error, { userId });
            throw error;
        }
    }

    async save(conversation: Conversation): Promise<Conversation> {
        try {
            this.logger.debug('Saving conversation', {
                conversationId: conversation.id,
                buyerId: conversation.buyerId,
                sellerId: conversation.sellerId,
                isArchived: conversation.isArchived
            });

            const savedConversation = await this.prisma.conversation.upsert({
                where: { id: conversation.id },
                create: {
                    id: conversation.id,
                    buyerId: conversation.buyerId,
                    sellerId: conversation.sellerId,
                    archivedByBuyer: conversation.archivedByBuyer,
                    archivedBySeller: conversation.archivedBySeller,
                    archivedAt: conversation.archivedAt,
                    createdAt: conversation.createdAt,
                    updatedAt: conversation.updatedAt
                },
                update: {
                    archivedByBuyer: conversation.archivedByBuyer,
                    archivedBySeller: conversation.archivedBySeller,
                    archivedAt: conversation.archivedAt,
                    updatedAt: conversation.updatedAt
                }
            });

            const result = this.mapToDomain(savedConversation);

            this.logger.info('Conversation saved successfully', {
                conversationId: result.id,
                buyerId: result.buyerId,
                sellerId: result.sellerId,
                isArchived: result.isArchived
            });

            return result;

        } catch (error) {
            this.logger.error('Error saving conversation', error as Error, {
                conversationId: conversation.id,
                buyerId: conversation.buyerId
            });
            throw error;
        }
    }

    async delete(conversationId: string): Promise<void> {
        try {
            this.logger.debug('Deleting conversation', { conversationId });

            await this.prisma.conversation.delete({
                where: { id: conversationId }
            });

            this.logger.info('Conversation deleted successfully', { conversationId });

        } catch (error) {
            this.logger.error('Error deleting conversation', error as Error, { conversationId });
            throw error;
        }
    }

    // Méthode utilitaire de mapping
    private mapToDomain(conversationData: any): Conversation {
        return new Conversation(
            conversationData.id,
            conversationData.buyerId,
            conversationData.sellerId,
            conversationData.archivedByBuyer,
            conversationData.archivedBySeller,
            conversationData.archivedAt,
            conversationData.createdAt,
            conversationData.updatedAt
        );
    }
}