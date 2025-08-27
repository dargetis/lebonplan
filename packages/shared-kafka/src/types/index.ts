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

// Standard event patterns for your domain
export const KAFKA_EVENTS = {
    // Notifications
    NOTIFICATION_SEND: 'notification.send',

    // Negotiations
    NEGOTIATION_STARTED: 'negotiation.started',
    NEGOTIATION_MESSAGE_SENT: 'negotiation.message.sent',
    NEGOTIATION_ACCEPTED: 'negotiation.accepted',
    NEGOTIATION_REJECTED: 'negotiation.rejected',

    // Conversations
    CONVERSATION_STARTED: 'conversation.started',
    CONVERSATION_MESSAGE_SENT: 'conversation.message.sent',
    CONVERSATION_ARCHIVED: 'conversation.archived',

    // Coupons
    COUPON_GENERATED: 'coupon.generated',
    COUPON_USED: 'coupon.used',
    COUPON_UPDATED: 'coupon.updated',

    // Cart
    CART_ITEM_ADDED: 'cart.item.added',
    CART_ITEM_REMOVED: 'cart.item.removed',

    // Orders
    ORDER_CREATED: 'order.created',
    ESCROW_FUNDS_LOCKED: 'escrow.funds.locked',
    ESCROW_FUNDS_RELEASED: 'escrow.funds.released',

    // Payments
    PAYMENT_INITIATED: 'payment.initiated',
    PAYMENT_COMPLETED: 'payment.completed',
    PAYMENT_FAILED: 'payment.failed',

    // Logistics
    PACKAGE_GENERATED: 'logistics.package.generated',
    PACKAGE_STATUS_UPDATED: 'logistics.package.status.updated',
    PACKAGE_DEPOSITED: 'logistics.package.deposited',
    PACKAGE_IN_TRANSIT: 'logistics.package.in_transit',
    PACKAGE_DELIVERED: 'logistics.package.delivered',
    
    // Delivery Management
    DELIVERY_INITIATED: 'logistics.delivery.initiated',
    DELIVERY_STEP_ADDED: 'logistics.delivery.step.added',
    DELIVERY_STEP_UPDATED: 'logistics.delivery.step.updated',
    DELIVERY_STEP_REMOVED: 'logistics.delivery.step.removed',
    PACKAGE_STEP_COMPLETED: 'logistics.package.step.completed',
    PACKAGE_STEP_STARTED: 'logistics.package.step.started',

    // Users
    USER_REGISTERED: 'user.registered',
    USER_VERIFIED: 'user.verified',

    // Announcements
    ANNOUNCEMENT_PUBLISHED: 'announcement.published',
    ANNOUNCEMENT_SOLD: 'announcement.sold'
} as const;

export type KafkaEventType = typeof KAFKA_EVENTS[keyof typeof KAFKA_EVENTS];