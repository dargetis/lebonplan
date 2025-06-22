import { Injectable } from '@nestjs/common';
import { PrismaClient, NegotiationStatus } from '../../../generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { Negotiation } from '../../domain/entities/negotiation.entity';
import { NegotiationRepository } from '../../application/ports/negotiation.repository';

@Injectable()
export class PrismaNegotiationRepository implements NegotiationRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findById(negotiationId: string): Promise<Negotiation | null> {
        try {
            this.logger.debug('Finding negotiation by ID', { negotiationId });

            const negotiationData = await this.prisma.negotiation.findUnique({
                where: { id: negotiationId }
            });

            if (!negotiationData) {
                this.logger.debug('Negotiation not found', { negotiationId });
                return null;
            }

            const negotiation = this.mapToDomain(negotiationData);

            this.logger.debug('Negotiation found', {
                negotiationId: negotiation.id,
                conversationId: negotiation.conversationId,
                status: negotiation.status
            });

            return negotiation;

        } catch (error) {
            this.logger.error('Error finding negotiation by ID', error as Error, { negotiationId });
            throw error;
        }
    }

    async findByAnnounceAndBuyer(announceId: string, buyerId: string): Promise<Negotiation | null> {
        try {
            this.logger.debug('Finding negotiation by announce and buyer', { announceId, buyerId });

            const negotiationData = await this.prisma.negotiation.findFirst({
                where: {
                    announceId,
                    conversation: {
                        buyerId: buyerId
                    }
                },
                orderBy: { createdAt: 'desc' } // La plus récente
            });

            if (!negotiationData) {
                this.logger.debug('Negotiation not found for announce and buyer', { announceId, buyerId });
                return null;
            }

            const negotiation = this.mapToDomain(negotiationData);

            this.logger.debug('Negotiation found for announce and buyer', {
                negotiationId: negotiation.id,
                announceId,
                buyerId,
                status: negotiation.status
            });

            return negotiation;

        } catch (error) {
            this.logger.error('Error finding negotiation by announce and buyer', error as Error, {
                announceId,
                buyerId
            });
            throw error;
        }
    }

    async findByUserId(userId: string): Promise<Negotiation[]> {
        try {
            this.logger.debug('Finding negotiations for user', { userId });

            const negotiationsData = await this.prisma.negotiation.findMany({
                where: {
                    conversation: {
                        OR: [
                            { buyerId: userId },
                            { sellerId: userId }
                        ]
                    }
                },
                orderBy: { createdAt: 'desc' }
            });

            const negotiations = negotiationsData.map(data => this.mapToDomain(data));

            this.logger.debug('Negotiations found for user', {
                userId,
                count: negotiations.length
            });

            return negotiations;

        } catch (error) {
            this.logger.error('Error finding negotiations for user', error as Error, { userId });
            throw error;
        }
    }

    async findByConversationId(conversationId: string): Promise<Negotiation[]> {
        try {
            this.logger.debug('Finding negotiations by conversation ID', { conversationId });

            const negotiationsData = await this.prisma.negotiation.findMany({
                where: { conversationId },
                orderBy: { createdAt: 'desc' }
            });

            const negotiations = negotiationsData.map(data => this.mapToDomain(data));

            this.logger.debug('Negotiations found for conversation', {
                conversationId,
                count: negotiations.length
            });

            return negotiations;

        } catch (error) {
            this.logger.error('Error finding negotiations by conversation ID', error as Error, { conversationId });
            throw error;
        }
    }

    async save(negotiation: Negotiation): Promise<Negotiation> {
        try {
            this.logger.debug('Saving negotiation', {
                negotiationId: negotiation.id,
                conversationId: negotiation.conversationId,
                status: negotiation.status
            });

            const savedNegotiation = await this.prisma.negotiation.upsert({
                where: { id: negotiation.id },
                create: {
                    id: negotiation.id,
                    conversationId: negotiation.conversationId,
                    announceId: negotiation.announceId,
                    proposedPrice: negotiation.proposedPrice,
                    status: negotiation.status as NegotiationStatus,
                    createdAt: negotiation.createdAt,
                    updatedAt: negotiation.updatedAt
                },
                update: {
                    status: negotiation.status as NegotiationStatus,
                    updatedAt: negotiation.updatedAt
                }
            });

            const result = this.mapToDomain(savedNegotiation);

            this.logger.info('Negotiation saved successfully', {
                negotiationId: result.id,
                conversationId: result.conversationId,
                status: result.status
            });

            return result;

        } catch (error) {
            this.logger.error('Error saving negotiation', error as Error, {
                negotiationId: negotiation.id,
                conversationId: negotiation.conversationId
            });
            throw error;
        }
    }

    async delete(negotiationId: string): Promise<void> {
        try {
            this.logger.debug('Deleting negotiation', { negotiationId });

            await this.prisma.negotiation.delete({
                where: { id: negotiationId }
            });

            this.logger.info('Negotiation deleted successfully', { negotiationId });

        } catch (error) {
            this.logger.error('Error deleting negotiation', error as Error, { negotiationId });
            throw error;
        }
    }

    // Méthode utilitaire de mapping
    private mapToDomain(negotiationData: any): Negotiation {
        return new Negotiation(
            negotiationData.id,
            negotiationData.conversationId,
            negotiationData.announceId,
            negotiationData.proposedPrice,
            negotiationData.status,
            negotiationData.createdAt,
            negotiationData.updatedAt
        );
    }
}