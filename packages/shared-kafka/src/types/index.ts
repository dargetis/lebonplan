export interface KafkaConfig {
    clientId: string;
    brokers: string[];
    groupId: string;
    retry?: {
        retries: number;
        initialRetryTime: number;
        maxRetryTime: number;
    };
}

export interface KafkaMessage {
    id: string;
    correlationId: string;
    eventType: string;
    timestamp: string;
    source: string;
    payload: any;
    metadata?: Record<string, any>;
}

export interface KafkaEventHandler {
    eventType: string;
    handler: (message: KafkaMessage) => Promise<void>;
}

// Topics pour LeBonPlan
export enum KafkaTopics {
    // Notifications
    NOTIFICATION_SEND = 'notification.send',

    // Escrow Sales
    NEGOTIATION_STARTED = 'escrow.negotiation.started',
    NEGOTIATION_MESSAGE_SENT = 'escrow.negotiation.message.sent',
    NEGOTIATION_ACCEPTED = 'escrow.negotiation.accepted',
    NEGOTIATION_REJECTED = 'escrow.negotiation.rejected',
    COUPON_GENERATED = 'escrow.coupon.generated',
    COUPON_USED = 'escrow.coupon.used',
    CART_ITEM_ADDED = 'escrow.cart.item.added',
    ORDER_CREATED = 'escrow.order.created',
    ESCROW_FUNDS_LOCKED = 'escrow.funds.locked',
    ESCROW_FUNDS_RELEASED = 'escrow.funds.released',

    // Payments
    PAYMENT_INITIATED = 'payment.initiated',
    PAYMENT_COMPLETED = 'payment.completed',
    PAYMENT_FAILED = 'payment.failed',

    // Logistics
    PACKAGE_GENERATED = 'logistics.package.generated',
    PACKAGE_DEPOSITED = 'logistics.package.deposited',
    PACKAGE_IN_TRANSIT = 'logistics.package.in_transit',
    PACKAGE_DELIVERED = 'logistics.package.delivered',

    // Users
    USER_REGISTERED = 'user.registered',
    USER_VERIFIED = 'user.verified',

    // Announcements
    ANNOUNCEMENT_PUBLISHED = 'announcement.published',
    ANNOUNCEMENT_SOLD = 'announcement.sold'
}

// Types d'événements pour les notifications
export enum NotificationEventTypes {
    EMAIL = 'email',
    SMS = 'sms',
    PUSH = 'push',
    SYSTEM = 'system'
}

// Payload pour les notifications
export interface NotificationPayload {
    type: NotificationEventTypes;
    recipientId: string;
    recipientPhone?: string;
    recipientEmail?: string;
    title: string;
    message: string;
    templateData?: Record<string, any>;
}

// Payload pour négociation
export interface NegotiationPayload {
    negotiationId: string;
    buyerId: string;
    sellerId: string;
    announceId: string;
    proposedPrice: number;
    originalPrice: number;
    message?: string;
}

// Payload pour les messages de négociation
export interface NegotiationMessagePayload {
    negotiationId: string;
    messageId: string;
    senderId: string;
    receiverId: string;
    message: string;
    messageType: 'USER' | 'SYSTEM';
}

// Payload pour les coupons
export interface CouponPayload {
    couponId: string;
    negotiationId: string;
    sellerId: string;
    buyerId: string;
    announceId: string;
    discountAmount: number;
    finalPrice: number;
    expiresAt: string;
}

// Payload pour le panier
export interface CartPayload {
    cartId: string;
    buyerId: string;
    announceId: string;
    sellerId: string;
    quantity: number;
    unitPrice: number;
    couponId?: string;
}

// Payload pour les commandes
export interface OrderPayload {
    orderId: string;
    buyerId: string;
    sellerId: string;
    totalAmount: number;
    items: Array<{
        announceId: string;
        quantity: number;
        unitPrice: number;
    }>;
    deliveryInfo: {
        relayPointId: string;
        buyerPhone: string;
        buyerEmail: string;
    };
}