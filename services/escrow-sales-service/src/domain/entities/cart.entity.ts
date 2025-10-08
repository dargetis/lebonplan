import { CartItem } from './cart-item.entity';
import { DomainError } from '../errors/domain.error';

export class Cart {
    constructor(
        public readonly id: string,
        public readonly buyerId: string,
        public readonly items: CartItem[] = [],
        public readonly createdAt: Date = new Date(),
        public readonly updatedAt: Date = new Date()
    ) {
        this.validateBuyerId();
    }

    private validateBuyerId(): void {
        if (!this.buyerId || this.buyerId.trim().length === 0) {
            throw new DomainError('Cart must have a valid buyer ID');
        }
    }

    // Règles métier du panier
    addItem(item: CartItem): Cart {
        this.validateItemCanBeAdded(item);

        // Vérifier si l'article existe déjà (même announce - business rule: même vendeur)
        const existingItemIndex = this.items.findIndex(
            existing => existing.announceId === item.announceId
        );

        let updatedItems: CartItem[];

        if (existingItemIndex >= 0) {
            // Mettre à jour l'article existant
            const existingItem = this.items[existingItemIndex];
            
            // Si nouveau coupon fourni, utiliser le nouveau coupon et prix
            // Sinon garder l'ancien coupon et prix
            const finalCouponId = item.couponId || existingItem.couponId;
            const finalPrice = item.couponId ? item.unitPrice : existingItem.unitPrice;
            
            // Quantité toujours additive
            const newQuantity = existingItem.quantity + item.quantity;
            
            const updatedItem = new CartItem(
                existingItem.id,
                existingItem.cartId,
                existingItem.announceId,
                newQuantity,
                finalPrice,
                finalCouponId,
                existingItem.createdAt,
                new Date()
            );

            updatedItems = [...this.items];
            updatedItems[existingItemIndex] = updatedItem;
        } else {
            // Ajouter le nouvel article
            updatedItems = [...this.items, item];
        }

        return new Cart(
            this.id,
            this.buyerId,
            updatedItems,
            this.createdAt,
            new Date()
        );
    }

    private validateItemCanBeAdded(item: CartItem): void {
        // Règle métier : Maximum 10 articles différents dans un panier
        if (this.items.length >= 10) {
            throw new DomainError('Cannot add more than 10 different items to cart');
        }

        // Règle métier : Un acheteur ne peut pas acheter ses propres annonces
        // Note: Cette vérification sera faite au niveau Use Case avec les données d'announce

        // Règle métier : Quantity doit être positive
        if (item.quantity <= 0) {
            throw new DomainError('Item quantity must be positive');
        }
    }

    removeItem(announceId: string, couponId?: string): Cart {
        let filteredItems: CartItem[];
        
        // If couponId is provided, use exact matching
        if (couponId !== undefined) {
            filteredItems = this.items.filter(
                item => !(item.announceId === announceId && 
                         (item.couponId === couponId || (item.couponId == null && couponId == null)))
            );
        } else {
            // If no couponId provided, remove any item with this announceId
            filteredItems = this.items.filter(item => item.announceId !== announceId);
        }

        if (filteredItems.length === this.items.length) {
            throw new DomainError('Item not found in cart');
        }

        return new Cart(
            this.id,
            this.buyerId,
            filteredItems,
            this.createdAt,
            new Date()
        );
    }

    updateItemQuantity(announceId: string, newQuantity: number, couponId?: string): Cart {
        if (newQuantity <= 0) {
            return this.removeItem(announceId, couponId);
        }

        const itemIndex = this.items.findIndex(
            item => item.announceId === announceId && 
                    (item.couponId === couponId || (item.couponId == null && couponId == null))
        );

        if (itemIndex === -1) {
            throw new DomainError('Item not found in cart');
        }

        const updatedItems = [...this.items];
        updatedItems[itemIndex] = this.items[itemIndex].updateQuantity(newQuantity);

        return new Cart(
            this.id,
            this.buyerId,
            updatedItems,
            this.createdAt,
            new Date()
        );
    }

    clear(): Cart {
        return new Cart(
            this.id,
            this.buyerId,
            [],
            this.createdAt,
            new Date()
        );
    }

    // Getters pour les calculs
    get totalItems(): number {
        return this.items.reduce((total, item) => total + item.quantity, 0);
    }

    get totalAmount(): number {
        return this.items.reduce((total, item) => total + item.totalPrice, 0);
    }

    get isEmpty(): boolean {
        return this.items.length === 0;
    }

    // Vérifications d'état
    hasItem(announceId: string, couponId?: string): boolean {
        return this.items.some(
            item => item.announceId === announceId && 
                    (item.couponId === couponId || (item.couponId == null && couponId == null))
        );
    }

    getItem(announceId: string, couponId?: string): CartItem | undefined {
        // If couponId is provided, use exact matching
        if (couponId !== undefined) {
            return this.items.find(
                item => item.announceId === announceId && 
                        (item.couponId === couponId || (item.couponId == null && couponId == null))
            );
        }
        // If no couponId provided, return any item with this announceId
        return this.items.find(item => item.announceId === announceId);
    }

    // Méthodes pour validation avant commande
    canBeConvertedToOrder(): boolean {
        return !this.isEmpty && this.allItemsAreValid();
    }

    private allItemsAreValid(): boolean {
        // Tous les articles doivent avoir des prix valides
        return this.items.every(item => item.unitPrice > 0 && item.quantity > 0);
    }

    // Grouper les articles par vendeur (pour créer plusieurs commandes si nécessaire)
    getItemsBySeller(): Map<string, CartItem[]> {
        // Note: sellerId sera récupéré via announce-service au niveau Use Case
        // Pour l'instant, on retourne tous les items ensemble
        const sellerMap = new Map<string, CartItem[]>();
        sellerMap.set('unknown', this.items);
        return sellerMap;
    }
}