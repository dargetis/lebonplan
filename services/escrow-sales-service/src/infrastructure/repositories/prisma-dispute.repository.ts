import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import {
    Dispute,
    DisputeEvidence,
    DisputeUpdate,
    CreateDisputeData,
    DisputeFilters,
    DisputeRepository
} from '../../application/ports/dispute.repository';

@Injectable()
export class PrismaDisputeRepository implements DisputeRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async create(data: CreateDisputeData): Promise<Dispute> {
        try {
            const dispute = await this.prisma.dispute.create({
                data: {
                    id: data.id,
                    escrowId: data.escrowId,
                    orderId: data.orderId,
                    buyerId: data.buyerId,
                    sellerId: data.sellerId,
                    description: data.description,
                    evidences: '[]',
                    updates: '[]'
                }
            });

            this.logger.info('Dispute created', { disputeId: dispute.id, escrowId: data.escrowId });
            return this.mapToDomain(dispute);
        } catch (error) {
            this.logger.error('Error creating dispute', error as Error, { escrowId: data.escrowId });
            throw error;
        }
    }

    async findById(id: string): Promise<Dispute | null> {
        try {
            const dispute = await this.prisma.dispute.findUnique({ where: { id } });
            return dispute ? this.mapToDomain(dispute) : null;
        } catch (error) {
            this.logger.error('Error finding dispute by ID', error as Error, { id });
            throw error;
        }
    }

    async findByEscrowId(escrowId: string): Promise<Dispute | null> {
        try {
            const dispute = await this.prisma.dispute.findUnique({ where: { escrowId } });
            return dispute ? this.mapToDomain(dispute) : null;
        } catch (error) {
            this.logger.error('Error finding dispute by escrowId', error as Error, { escrowId });
            throw error;
        }
    }

    async findByBuyerId(buyerId: string): Promise<Dispute[]> {
        try {
            const disputes = await this.prisma.dispute.findMany({
                where: { buyerId },
                orderBy: { createdAt: 'desc' }
            });
            return disputes.map(d => this.mapToDomain(d));
        } catch (error) {
            this.logger.error('Error finding disputes by buyerId', error as Error, { buyerId });
            throw error;
        }
    }

    async findBySellerId(sellerId: string): Promise<Dispute[]> {
        try {
            const disputes = await this.prisma.dispute.findMany({
                where: { sellerId },
                orderBy: { createdAt: 'desc' }
            });
            return disputes.map(d => this.mapToDomain(d));
        } catch (error) {
            this.logger.error('Error finding disputes by sellerId', error as Error, { sellerId });
            throw error;
        }
    }

    async listWithFilters(filters: DisputeFilters): Promise<{ items: Dispute[]; total: number }> {
        try {
            const page = filters.page ?? 1;
            const limit = filters.limit ?? 20;
            const skip = (page - 1) * limit;

            const where: any = {};
            if (filters.status) where.status = filters.status;
            if (filters.buyerId) where.buyerId = filters.buyerId;
            if (filters.sellerId) where.sellerId = filters.sellerId;
            if (filters.orderId) where.orderId = filters.orderId;

            const [items, total] = await this.prisma.$transaction([
                this.prisma.dispute.findMany({
                    where,
                    orderBy: { createdAt: 'desc' },
                    skip,
                    take: limit
                }),
                this.prisma.dispute.count({ where })
            ]);

            return { items: items.map(d => this.mapToDomain(d)), total };
        } catch (error) {
            this.logger.error('Error listing disputes with filters', error as Error, filters as any);
            throw error;
        }
    }

    async update(
        id: string,
        data: Partial<Pick<Dispute, 'status' | 'moderatorRequestedAt' | 'resolvedAt' | 'resolvedBy' | 'resolution' | 'resolutionNote'>>
    ): Promise<Dispute> {
        try {
            const updated = await this.prisma.dispute.update({
                where: { id },
                data: data as any
            });

            this.logger.debug('Dispute updated', { disputeId: id, status: data.status });
            return this.mapToDomain(updated);
        } catch (error) {
            this.logger.error('Error updating dispute', error as Error, { id });
            throw error;
        }
    }

    async appendEvidence(id: string, evidence: DisputeEvidence): Promise<Dispute> {
        try {
            const current = await this.prisma.dispute.findUniqueOrThrow({ where: { id } });
            const evidences: DisputeEvidence[] = JSON.parse(current.evidences || '[]');
            evidences.push(evidence);

            const updated = await this.prisma.dispute.update({
                where: { id },
                data: { evidences: JSON.stringify(evidences) }
            });

            return this.mapToDomain(updated);
        } catch (error) {
            this.logger.error('Error appending evidence', error as Error, { id });
            throw error;
        }
    }

    async appendUpdate(id: string, update: DisputeUpdate): Promise<Dispute> {
        try {
            const current = await this.prisma.dispute.findUniqueOrThrow({ where: { id } });
            const updates: DisputeUpdate[] = JSON.parse(current.updates || '[]');
            updates.push(update);

            const updated = await this.prisma.dispute.update({
                where: { id },
                data: { updates: JSON.stringify(updates) }
            });

            return this.mapToDomain(updated);
        } catch (error) {
            this.logger.error('Error appending update', error as Error, { id });
            throw error;
        }
    }

    private mapToDomain(raw: any): Dispute {
        return {
            id: raw.id,
            escrowId: raw.escrowId,
            orderId: raw.orderId,
            buyerId: raw.buyerId,
            sellerId: raw.sellerId,
            status: raw.status,
            description: raw.description,
            evidences: JSON.parse(raw.evidences || '[]'),
            updates: JSON.parse(raw.updates || '[]'),
            moderatorRequestedAt: raw.moderatorRequestedAt,
            resolvedAt: raw.resolvedAt,
            resolvedBy: raw.resolvedBy,
            resolution: raw.resolution,
            resolutionNote: raw.resolutionNote,
            createdAt: raw.createdAt,
            updatedAt: raw.updatedAt
        };
    }
}
