import { Cart } from '../../domain/entities/cart.entity';

export interface CartRepository {
    findByBuyerId(buyerId: string): Promise<Cart | null>;
    save(cart: Cart): Promise<Cart>;
    delete(cartId: string): Promise<void>;
    existsByBuyerId(buyerId: string): Promise<boolean>;
}