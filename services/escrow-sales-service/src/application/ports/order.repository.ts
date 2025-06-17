import { Order } from '../../domain/entities/order.entity';

export interface OrderRepository {
    findById(orderId: string): Promise<Order | null>;
    findByBuyerId(buyerId: string): Promise<Order[]>;
    save(order: Order): Promise<Order>;
    update(order: Order): Promise<Order>;
    delete(orderId: string): Promise<void>;
}