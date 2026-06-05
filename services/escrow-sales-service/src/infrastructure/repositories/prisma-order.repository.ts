import { Injectable } from '@nestjs/common';
import { PrismaClient, OrderStatus, FulfillmentMode } from '@generated/prisma';
import { LoggerService } from '@lebonplan/shared-logging';

import { Order } from '../../domain/entities/order.entity';
import { OrderItem } from '../../domain/entities/order-item.entity';
import { OrderRepository } from '../../application/ports/order.repository';

@Injectable()
export class PrismaOrderRepository implements OrderRepository {
    constructor(
        private readonly prisma: PrismaClient,
        private readonly logger: LoggerService
    ) { }

    async findById(orderId: string): Promise<Order | null> {
        try {
            this.logger.debug('Finding order by ID', { orderId });

            const orderData = await this.prisma.order.findUnique({
                where: { id: orderId },
                include: {
                    items: true,
                    escrows: true
                }
            });

            if (!orderData) {
                this.logger.debug('Order not found', { orderId });
                return null;
            }

            return this.mapToDomain(orderData);

        } catch (error) {
            this.logger.error('Error finding order by ID', error as Error, { orderId });
            throw error;
        }
    }

    async findByBuyerId(buyerId: string): Promise<Order[]> {
        try {
            this.logger.debug('Finding orders by buyer ID', { buyerId });

            const ordersData = await this.prisma.order.findMany({
                where: { buyerId },
                include: {
                    items: true,
                    escrows: true
                },
                orderBy: { createdAt: 'desc' }
            });

            const orders = ordersData.map(orderData => this.mapToDomain(orderData));

            this.logger.debug('Orders found by buyer ID', {
                buyerId,
                count: orders.length
            });

            return orders;

        } catch (error) {
            this.logger.error('Error finding orders by buyer ID', error as Error, { buyerId });
            throw error;
        }
    }

    async findAll(limit: number = 10, offset: number = 0, status?: string): Promise<Order[]> {
        try {
            this.logger.debug('Finding all orders (admin)', { limit, offset, status });

            const where: any = {};
            if (status) {
                where.status = status as OrderStatus;
            }

            const ordersData = await this.prisma.order.findMany({
                where,
                include: {
                    items: true,
                    escrows: true
                },
                orderBy: { createdAt: 'desc' },
                take: limit,
                skip: offset
            });

            const orders = ordersData.map(orderData => this.mapToDomain(orderData));

            this.logger.debug('All orders found (admin)', {
                count: orders.length,
                limit,
                offset,
                status
            });

            return orders;

        } catch (error) {
            this.logger.error('Error finding all orders', error as Error, { limit, offset, status });
            throw error;
        }
    }

    async count(status?: string): Promise<number> {
        try {
            this.logger.debug('Counting all orders (admin)', { status });

            const where: any = {};
            if (status) {
                where.status = status as OrderStatus;
            }

            const count = await this.prisma.order.count({ where });

            this.logger.debug('Orders counted (admin)', { count, status });

            return count;

        } catch (error) {
            this.logger.error('Error counting orders', error as Error, { status });
            throw error;
        }
    }

    async countByBuyerIdAndStatus(buyerId: string, status: string): Promise<number> {
        try {
            this.logger.debug('Counting buyer orders by status', { buyerId, status });

            const count = await this.prisma.order.count({
                where: {
                    buyerId,
                    status: status as OrderStatus,
                },
            });

            this.logger.debug('Buyer orders counted by status', { buyerId, status, count });

            return count;
        } catch (error) {
            this.logger.error('Error counting buyer orders by status', error as Error, {
                buyerId,
                status,
            });
            throw error;
        }
    }

    async save(order: Order): Promise<Order> {
        try {
            this.logger.debug('Saving order', {
                orderId: order.id,
                buyerId: order.buyerId,
                totalAmount: order.totalAmount,
                itemsCount: order.items.length
            });

            const savedOrder = await this.prisma.order.create({
                data: {
                    id: order.id,
                    buyerId: order.buyerId,
                    totalAmount: order.totalAmount,
                    status: order.status as OrderStatus,
                    fulfillmentMode: order.fulfillmentMode as FulfillmentMode,
                    buyerPhone: order.buyerPhone,
                    buyerEmail: order.buyerEmail,
                    relayPointId: order.relayPointId,
                    // ✅ NOUVEAUX CHAMPS
                    buyerAddressId: order.buyerAddressId ?? null,
                    calculatedRoutesId: order.calculatedRoutesId ?? null,
                    selectedRouteIds: order.selectedRoutes || '[]',
                    itemsTotalAmount: order.itemsTotalAmount ?? order.totalAmount,
                    totalLogisticsCost: order.totalLogisticsCost ?? 0,
                    createdAt: order.createdAt,
                    updatedAt: order.updatedAt,
                    items: {
                        create: order.items.map(item => ({
                            id: item.id,
                            announceId: item.announceId,
                            sellerId: item.sellerId,
                            name: item.name,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            originalUnitPrice: item.originalUnitPrice,
                            couponId: item.couponId,
                            discountAmount: item.discountAmount,
                            metadata: JSON.stringify(item.metadata),
                            createdAt: item.createdAt
                        }))
                    }
                },
                include: {
                    items: true,
                    escrows: true
                }
            });

            const result = this.mapToDomain(savedOrder);

            this.logger.info('Order saved successfully', {
                orderId: result.id,
                buyerId: result.buyerId,
                totalAmount: result.totalAmount,
                itemsCount: result.items.length
            });

            return result;

        } catch (error) {
            this.logger.error('Error saving order', error as Error, {
                orderId: order.id,
                buyerId: order.buyerId
            });
            throw error;
        }
    }

    async update(order: Order): Promise<Order> {
        try {
            this.logger.debug('Updating order', {
                orderId: order.id,
                status: order.status
            });

            const updatedOrder = await this.prisma.order.update({
                where: { id: order.id },
                data: {
                    status: order.status as OrderStatus,
                    updatedAt: order.updatedAt
                },
                include: {
                    items: true,
                    escrows: true
                }
            });

            const result = this.mapToDomain(updatedOrder);

            this.logger.info('Order updated successfully', {
                orderId: result.id,
                status: result.status
            });

            return result;

        } catch (error) {
            this.logger.error('Error updating order', error as Error, {
                orderId: order.id
            });
            throw error;
        }
    }

    async delete(orderId: string): Promise<void> {
        try {
            this.logger.debug('Deleting order', { orderId });

            await this.prisma.order.delete({
                where: { id: orderId }
            });

            this.logger.info('Order deleted successfully', { orderId });

        } catch (error) {
            this.logger.error('Error deleting order', error as Error, { orderId });
            throw error;
        }
    }

    // Méthode utilitaire de mapping
    private mapToDomain(orderData: any): Order {
        const orderItems = orderData.items.map((itemData: any) =>
            new OrderItem(
                itemData.id,
                itemData.orderId,
                itemData.announceId,
                itemData.sellerId,
                itemData.name,
                itemData.quantity,
                itemData.unitPrice,
                itemData.originalUnitPrice,
                itemData.couponId,
                itemData.discountAmount,
                itemData.metadata ? JSON.parse(itemData.metadata) : {},
                itemData.createdAt
            )
        );

        return new Order(
            orderData.id,
            orderData.buyerId,
            orderData.totalAmount,
            orderData.buyerPhone,
            orderData.buyerEmail,
            orderData.fulfillmentMode,
            orderData.relayPointId,
            orderData.status,
            orderItems,
            orderData.createdAt,
            orderData.updatedAt,
            // ✅ NOUVEAUX CHAMPS
            orderData.buyerAddressId,
            orderData.calculatedRoutesId,
            orderData.selectedRouteIds,
            orderData.itemsTotalAmount,
            orderData.totalLogisticsCost
        );
    }

    async getLogisticsInfo(orderId: string): Promise<{ calculatedRoutesId: string | null; selectedRoutes: string; fulfillmentMode: 'MANUAL' | 'LOGISTICS' } | null> {
        try {
            const orderData = await this.prisma.order.findUnique({
                where: { id: orderId },
                select: {
                    fulfillmentMode: true,
                    calculatedRoutesId: true,
                    selectedRouteIds: true
                }
            });

            if (!orderData) {
                return null;
            }

            return {
                fulfillmentMode: orderData.fulfillmentMode,
                calculatedRoutesId: orderData.calculatedRoutesId ?? null,
                selectedRoutes: orderData.selectedRouteIds || '[]'
            };
        } catch (error) {
            this.logger.error('Error getting logistics info', error as Error, { orderId });
            return null;
        }
    }
}
