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

// Standard event patterns organized by actual microservice name
export const KAFKA_EVENTS = {
    // ===== PAYMENTS-SERVICE =====
    'payments-service': {
        PAYMENT_INITIATED: 'payments.payment.initiated',
        PAYMENT_COMPLETED: 'payments.payment.completed',
        PAYMENT_FAILED: 'payments.payment.failed',
        PAYMENT_REFUNDED: 'payments.payment.refunded',
        PAYMENT_CANCELLED: 'payments.payment.cancelled'
    },

    // ===== LOGISTICS-SERVICE =====
    'logistics-service': {
        PACKAGE_GENERATED: 'logistics.package.generated',
        PACKAGE_STATUS_UPDATED: 'logistics.package.status.updated',
        PACKAGE_DEPOSITED: 'logistics.package.deposited',
        PACKAGE_IN_TRANSIT: 'logistics.package.in_transit',
        PACKAGE_SHIPPED: 'logistics.package.shipped',
        PACKAGE_DELIVERED: 'logistics.package.delivered',
        DELIVERY_INITIATED: 'logistics.delivery.initiated',
        DELIVERY_STEP_ADDED: 'logistics.delivery.step.added',
        DELIVERY_STEP_UPDATED: 'logistics.delivery.step.updated',
        DELIVERY_STEP_REMOVED: 'logistics.delivery.step.removed',
        PACKAGE_STEP_COMPLETED: 'logistics.package.step.completed',
        PACKAGE_STEP_STARTED: 'logistics.package.step.started'
    },

    // ===== ESCROW-SALES-SERVICE =====
    'escrow-sales-service': {
        // Escrow events
        ORDER_CREATED: 'escrow.order.created',
        PAYMENT_COMPLETED: 'escrow.payment.completed', // ✅ AJOUTÉ : événement émis par escrow vers logistics
        PAYMENT_FAILED: 'escrow.payment.failed',       // ✅ AJOUTÉ : événement émis par escrow vers logistics
        ESCROW_FUNDS_LOCKED: 'escrow.funds.locked',
        ESCROW_FUNDS_RELEASED: 'escrow.funds.released',
        ESCROW_FUNDS_REFUNDED: 'escrow.funds.refunded',
        ESCROW_DISPUTE_OPENED: 'escrow.dispute.opened',
        ESCROW_DISPUTE_RESOLVED: 'escrow.dispute.resolved',

        // Cart events (managed by escrow-sales-service)
        CART_ITEM_ADDED: 'escrow.cart.item.added',
        CART_ITEM_REMOVED: 'escrow.cart.item.removed',
        CART_CLEARED: 'escrow.cart.cleared',
        CART_ABANDONED: 'escrow.cart.abandoned',

        // Coupons events (managed by escrow-sales-service)
        COUPON_GENERATED: 'escrow.coupon.generated',
        COUPON_USED: 'escrow.coupon.used',
        COUPON_UPDATED: 'escrow.coupon.updated',
        COUPON_EXPIRED: 'escrow.coupon.expired',
        COUPON_DELETED: 'escrow.coupon.deleted',

        // Conversations events (managed by escrow-sales-service)
        CONVERSATION_STARTED: 'escrow.conversation.started',
        CONVERSATION_MESSAGE_SENT: 'escrow.conversation.message.sent',
        CONVERSATION_ARCHIVED: 'escrow.conversation.archived',
        CONVERSATION_DELETED: 'escrow.conversation.deleted',

        // Negotiations events (managed by escrow-sales-service)
        NEGOTIATION_STARTED: 'escrow.negotiation.started',
        NEGOTIATION_MESSAGE_SENT: 'escrow.negotiation.message.sent',
        NEGOTIATION_ACCEPTED: 'escrow.negotiation.accepted',
        NEGOTIATION_REJECTED: 'escrow.negotiation.rejected',
        NEGOTIATION_CANCELLED: 'escrow.negotiation.cancelled'
    },

    // ===== ANNOUNCEMENTS-SERVICE =====
    'announcements-service': {
        ANNOUNCEMENT_PUBLISHED: 'announcements.announcement.published',
        ANNOUNCEMENT_UPDATED: 'announcements.announcement.updated',
        ANNOUNCEMENT_DELETED: 'announcements.announcement.deleted',
        ANNOUNCEMENT_SOLD: 'announcements.announcement.sold',
        ANNOUNCEMENT_VIEWED: 'announcements.announcement.viewed',
        ANNOUNCEMENT_FAVORITED: 'announcements.announcement.favorited'
    },

    // ===== NOTIFICATIONS-SERVICE =====
    'notifications-service': {
        NOTIFICATION_SEND: 'notifications.notification.send',
        NOTIFICATION_SENT: 'notifications.notification.sent',
        NOTIFICATION_FAILED: 'notifications.notification.failed',
        NOTIFICATION_DELIVERED: 'notifications.notification.delivered',
        NOTIFICATION_READ: 'notifications.notification.read'
    },

    // ===== USERS-SERVICE =====
    'users-service': {
        USER_REGISTERED: 'users.user.registered',
        USER_VERIFIED: 'users.user.verified',
        USER_UPDATED: 'users.user.updated',
        USER_DELETED: 'users.user.deleted',
        USER_LOGIN: 'users.user.login',
        USER_LOGOUT: 'users.user.logout',
        USER_PASSWORD_CHANGED: 'users.user.password.changed',
        USER_EMAIL_CHANGED: 'users.user.email.changed'
    }
} as const;

// Type qui extrait toutes les valeurs string de tous les services
export type KafkaEventType = {
    [K in keyof typeof KAFKA_EVENTS]: typeof KAFKA_EVENTS[K][keyof typeof KAFKA_EVENTS[K]]
}[keyof typeof KAFKA_EVENTS];