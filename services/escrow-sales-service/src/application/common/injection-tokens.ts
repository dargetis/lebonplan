// Tokens d'injection pour éviter les références circulaires
export const CART_REPOSITORY = Symbol('CartRepository');
export const COUPON_REPOSITORY = Symbol('CouponRepository');
export const ANNOUNCE_SERVICE = Symbol('AnnounceService');
export const NEGOTIATION_REPOSITORY = Symbol('NegotiationRepository');
export const MESSAGE_REPOSITORY = Symbol('MessageRepository');
export const CONVERSATION_REPOSITORY = Symbol('ConversationRepository');
export const MESSAGE_COUPON_REPOSITORY = Symbol('MessageCouponRepository');
export const MESSAGE_NEGOTIATION_REPOSITORY = Symbol('MessageNegotiationRepository');
export const ORDER_REPOSITORY = Symbol('OrderRepository');
export const ESCROW_REPOSITORY = Symbol('EscrowRepository');
export const PAYMENT_SERVICE = Symbol('PaymentService');
export const LOGISTICS_SERVICE = Symbol('LogisticsService');
export const DISPUTE_REPOSITORY = Symbol('DisputeRepository');