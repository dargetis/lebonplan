import { Order } from '../../domain/entities/order.entity';

export interface OrderRepository {
    findById(orderId: string): Promise<Order | null>;
    findByBuyerId(buyerId: string): Promise<Order[]>;
    findAll(limit: number, offset: number, status?: string): Promise<Order[]>;
    count(status?: string): Promise<number>;
    countByBuyerIdAndStatus(buyerId: string, status: string): Promise<number>;
    save(order: Order): Promise<Order>;
    update(order: Order): Promise<Order>;
    delete(orderId: string): Promise<void>;
    getLogisticsInfo(orderId: string): Promise<{
        calculatedRoutesId: string | null;
        selectedRoutes: string;
        fulfillmentMode: 'MANUAL' | 'LOGISTICS';
    } | null>;
}
