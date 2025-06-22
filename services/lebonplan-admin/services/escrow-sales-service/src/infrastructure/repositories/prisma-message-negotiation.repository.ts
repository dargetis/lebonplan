import { Injectable } from '@nestjs/common';
import { PrismaClient } from '../../../generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { MessageNegotiation } from '../../domain/entities/message-negotiation.entity';
import { MessageNegotiationRepository } from '../../application/ports/message-negotiation.repository';

@Injectable()
export class PrismaMessageNegotiationRepository implements MessageNegotiationRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findById(id: string): Promise<MessageNegotiation | null> {
        try {
            this.logger.debug('Finding message negotiation by ID', { id });

            const data = await this.prisma.messageNegotiation.findUnique({
                where: { id }
            });

            if (!data) {
                this.logger.debug('Message negotiation not found', { id });
                return null;
            }

            return this.mapToDomain(data);

        } catch (error) {
            this.logger.error('Error finding message negotiation by ID', error as Error, { id });
            throw error;
        }
    }

    async findByMessageId(messageId: string): Promise<MessageNegotiation[]> {
        try {
            this.logger.debug('Finding message negotiations by message ID', { messageId });

            const dataList = await this.prisma.messageNegotiation.findMany({
                where: { messageId }
            });

            return dataList.map(data => this.mapToDomain(data));

        } catch (error) {
            this.logger.error('Error finding message negotiations by message ID', error as Error, { messageId });
            throw error;
        }
    }

    async findByMessageIds(messageIds: string[]): Promise<MessageNegotiation[]> {
        try {
            this.logger.debug('Finding message negotiations by message IDs', { messageIds, count: messageIds.length });

            const dataList = await this.prisma.messageNegotiation.findMany({
                where: {
                    messageId: {
                        in: messageIds
                    }
                }
            });

            const messageNegotiations = dataList.map(data => this.mapToDomain(data));

            this.logger.debug('Message negotiations found by message IDs', {
                requested: messageIds.length,
                found: messageNegotiations.length
            });

            return messageNegotiations;

        } catch (error) {
            this.logger.error('Error finding message negotiations by message IDs', error as Error, { messageIds });
            throw error;
        }
    }

    async findByNegotiationId(negotiationId: string): Promise<MessageNegotiation[]> {
        try {
            this.logger.debug('Finding message negotiations by negotiation ID', { negotiationId });

            const dataList = await this.prisma.messageNegotiation.findMany({
                where: { negotiationId }
            });

            return dataList.map(data => this.mapToDomain(data));

        } catch (error) {
            this.logger.error('Error finding message negotiations by negotiation ID', error as Error, { negotiationId });
            throw error;
        }
    }

    async save(messageNegotiation: MessageNegotiation): Promise<MessageNegotiation> {
        try {
            this.logger.debug('Saving message negotiation', {
                id: messageNegotiation.id,
                messageId: messageNegotiation.messageId,
                negotiationId: messageNegotiation.negotiationId
            });

            const savedData = await this.prisma.messageNegotiation.upsert({
                where: { id: messageNegotiation.id },
                create: {
                    id: messageNegotiation.id,
                    messageId: messageNegotiation.messageId,
                    negotiationId: messageNegotiation.negotiationId,
                    createdAt: messageNegotiation.createdAt
                },
                update: {
                    messageId: messageNegotiation.messageId,
                    negotiationId: messageNegotiation.negotiationId
                }
            });

            const result = this.mapToDomain(savedData);

            this.logger.info('Message negotiation saved successfully', {
                id: result.id,
                messageId: result.messageId,
                negotiationId: result.negotiationId
            });

            return result;

        } catch (error) {
            this.logger.error('Error saving message negotiation', error as Error, {
                id: messageNegotiation.id,
                messageId: messageNegotiation.messageId,
                negotiationId: messageNegotiation.negotiationId
            });
            throw error;
        }
    }

    async delete(id: string): Promise<void> {
        try {
            this.logger.debug('Deleting message negotiation', { id });

            await this.prisma.messageNegotiation.delete({
                where: { id }
            });

            this.logger.info('Message negotiation deleted successfully', { id });

        } catch (error) {
            this.logger.error('Error deleting message negotiation', error as Error, { id });
            throw error;
        }
    }

    // Méthode utilitaire de mapping
    private mapToDomain(data: any): MessageNegotiation {
        return new MessageNegotiation(
            data.id,
            data.messageId,
            data.negotiationId,
            data.createdAt
        );
    }
}