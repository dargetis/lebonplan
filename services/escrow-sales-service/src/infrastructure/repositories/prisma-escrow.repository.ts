import { Injectable } from '@nestjs/common';
import { PrismaClient, EscrowStatus } from '@generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { Escrow } from '../../domain/entities/escrow.entity';
import { EscrowRepository } from '../../application/ports/escrow.repository';

@Injectable()
export class PrismaEscrowRepository implements EscrowRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findById(escrowId: string): Promise<Escrow | null> {
        try {
            this.logger.debug('Finding escrow by ID', { escrowId });

            const escrowData = await this.prisma.escrow.findUnique({
                where: { id: escrowId }
            });

            if (!escrowData) {
                this.logger.debug('Escrow not found', { escrowId });
                return null;
            }

            return this.mapToDomain(escrowData);

        } catch (error) {
            this.logger.error('Error finding escrow by ID', error as Error, { escrowId });
            throw error;
        }
    }

    async findByOrderAndSeller(orderId: string, sellerId: string): Promise<Escrow | null> {
        try {
            this.logger.debug('Finding escrow by order and seller', { orderId, sellerId });

            const escrowData = await this.prisma.escrow.findUnique({
                where: {
                    orderId_sellerId: {
                        orderId,
                        sellerId
                    }
                }
            });

            if (!escrowData) {
                this.logger.debug('Escrow not found for order and seller', { orderId, sellerId });
                return null;
            }

            return this.mapToDomain(escrowData);

        } catch (error) {
            this.logger.error('Error finding escrow by order and seller', error as Error, { orderId, sellerId });
            throw error;
        }
    }

    async findByOrderId(orderId: string): Promise<Escrow[]> {
        try {
            this.logger.debug('Finding escrows by order ID', { orderId });

            const escrowsData = await this.prisma.escrow.findMany({
                where: { orderId },
                orderBy: { createdAt: 'asc' }
            });

            const escrows = escrowsData.map(data => this.mapToDomain(data));

            this.logger.debug('Escrows found by order ID', {
                orderId,
                count: escrows.length
            });

            return escrows;

        } catch (error) {
            this.logger.error('Error finding escrows by order ID', error as Error, { orderId });
            throw error;
        }
    }

    async findByBuyerId(buyerId: string): Promise<Escrow[]> {
        try {
            this.logger.debug('Finding escrows by buyer ID', { buyerId });

            const escrowsData = await this.prisma.escrow.findMany({
                where: { buyerId },
                orderBy: { createdAt: 'desc' }
            });

            const escrows = escrowsData.map(data => this.mapToDomain(data));

            this.logger.debug('Escrows found by buyer ID', {
                buyerId,
                count: escrows.length
            });

            return escrows;

        } catch (error) {
            this.logger.error('Error finding escrows by buyer ID', error as Error, { buyerId });
            throw error;
        }
    }

    async findBySellerId(sellerId: string): Promise<Escrow[]> {
        try {
            this.logger.debug('Finding escrows by seller ID', { sellerId });

            const escrowsData = await this.prisma.escrow.findMany({
                where: { sellerId },
                orderBy: { createdAt: 'desc' }
            });

            const escrows = escrowsData.map(data => this.mapToDomain(data));

            this.logger.debug('Escrows found by seller ID', {
                sellerId,
                count: escrows.length
            });

            return escrows;

        } catch (error) {
            this.logger.error('Error finding escrows by seller ID', error as Error, { sellerId });
            throw error;
        }
    }

    async findUnderReviewBefore(cutoff: Date): Promise<Escrow[]> {
        try {
            this.logger.debug('Finding under-review escrows before cutoff', { cutoff });

            const escrowsData = await this.prisma.escrow.findMany({
                where: {
                    status: 'UNDER_REVIEW',
                    underReviewAt: {
                        lte: cutoff
                    }
                },
                orderBy: { underReviewAt: 'asc' }
            });

            return escrowsData.map(data => this.mapToDomain(data));
        } catch (error) {
            this.logger.error('Error finding under-review escrows before cutoff', error as Error, {
                cutoff
            });
            throw error;
        }
    }

    async findByParticipant(userId: string): Promise<Escrow[]> {
        try {
            this.logger.debug('Finding escrows by participant ID', { userId });

            const escrowsData = await this.prisma.escrow.findMany({
                where: {
                    OR: [
                        { buyerId: userId },
                        { sellerId: userId }
                    ]
                },
                orderBy: { createdAt: 'desc' }
            });

            const escrows = escrowsData.map(data => this.mapToDomain(data));

            this.logger.debug('Escrows found by participant ID', {
                userId,
                count: escrows.length
            });

            return escrows;

        } catch (error) {
            this.logger.error('Error finding escrows by participant ID', error as Error, { userId });
            throw error;
        }
    }

    async save(escrow: Escrow): Promise<Escrow> {
        try {
            this.logger.debug('Saving escrow', {
                escrowId: escrow.id,
                orderId: escrow.orderId,
                sellerId: escrow.sellerId,
                amount: escrow.amount,
                status: escrow.status
            });

            const createData = {
                id: escrow.id,
                orderId: escrow.orderId,
                buyerId: escrow.buyerId,
                sellerId: escrow.sellerId,
                amount: escrow.amount,
                status: escrow.status as EscrowStatus,
                deliveryIds: escrow.deliveryIds,
                fundsLockedAt: escrow.fundsLockedAt,
                underReviewAt: escrow.underReviewAt,
                readyForSettlementAt: escrow.readyForSettlementAt,
                settlementStartedAt: escrow.settlementStartedAt,
                settledAt: escrow.settledAt,
                createdAt: escrow.createdAt,
                updatedAt: escrow.updatedAt
            };

            const savedEscrow = await this.prisma.escrow.create({
                data: createData as never
            });

            const result = this.mapToDomain(savedEscrow);

            this.logger.info('Escrow saved successfully', {
                escrowId: result.id,
                orderId: result.orderId,
                sellerId: result.sellerId,
                status: result.status
            });

            return result;

        } catch (error) {
            this.logger.error('Error saving escrow', error as Error, {
                escrowId: escrow.id,
                orderId: escrow.orderId,
                sellerId: escrow.sellerId
            });
            throw error;
        }
    }

    async update(escrow: Escrow): Promise<Escrow> {
        try {
            this.logger.debug('Updating escrow', {
                escrowId: escrow.id,
                status: escrow.status
            });

            const updateData = {
                status: escrow.status as EscrowStatus,
                deliveryIds: escrow.deliveryIds,
                fundsLockedAt: escrow.fundsLockedAt,
                underReviewAt: escrow.underReviewAt,
                readyForSettlementAt: escrow.readyForSettlementAt,
                settlementStartedAt: escrow.settlementStartedAt,
                settledAt: escrow.settledAt,
                disputeRefundAmount: escrow.disputeRefundAmount ?? null,
                updatedAt: escrow.updatedAt
            };

            const updatedEscrow = await this.prisma.escrow.update({
                where: { id: escrow.id },
                data: updateData as never
            });

            const result = this.mapToDomain(updatedEscrow);

            this.logger.info('Escrow updated successfully', {
                escrowId: result.id,
                status: result.status
            });

            return result;

        } catch (error) {
            this.logger.error('Error updating escrow', error as Error, {
                escrowId: escrow.id
            });
            throw error;
        }
    }

    async existsByOrderAndSeller(orderId: string, sellerId: string): Promise<boolean> {
        try {
            const count = await this.prisma.escrow.count({
                where: {
                    orderId,
                    sellerId
                }
            });

            const exists = count > 0;

            this.logger.debug('Escrow existence check', {
                orderId,
                sellerId,
                exists
            });

            return exists;

        } catch (error) {
            this.logger.error('Error checking escrow existence', error as Error, {
                orderId,
                sellerId
            });
            throw error;
        }
    }

    async countByUserAndStatus(userId: string, status: string, role: 'buyer' | 'seller'): Promise<number> {
        try {
            const whereCondition = role === 'buyer'
                ? { buyerId: userId, status: status as EscrowStatus }
                : { sellerId: userId, status: status as EscrowStatus };

            const count = await this.prisma.escrow.count({
                where: whereCondition
            });

            this.logger.debug('Escrow count by user and status', {
                userId,
                status,
                role,
                count
            });

            return count;

        } catch (error) {
            this.logger.error('Error counting escrows by user and status', error as Error, {
                userId,
                status,
                role
            });
            throw error;
        }
    }

    // Méthode utilitaire de mapping
    private mapToDomain(escrowData: any): Escrow {
        return new Escrow(
            escrowData.id,
            escrowData.orderId,
            escrowData.buyerId,
            escrowData.sellerId,
            escrowData.amount,
            escrowData.status,
            escrowData.deliveryIds ?? [],
            escrowData.fundsLockedAt,
            escrowData.underReviewAt,
            escrowData.readyForSettlementAt,
            escrowData.settlementStartedAt,
            escrowData.settledAt,
            escrowData.createdAt,
            escrowData.updatedAt
        );
    }
}
