"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationEventTypes = exports.KafkaTopics = void 0;
// Topics pour LeBonPlan
var KafkaTopics;
(function (KafkaTopics) {
    // Notifications
    KafkaTopics["NOTIFICATION_SEND"] = "notification.send";
    // Escrow Sales
    KafkaTopics["NEGOTIATION_STARTED"] = "escrow.negotiation.started";
    KafkaTopics["NEGOTIATION_MESSAGE_SENT"] = "escrow.negotiation.message.sent";
    KafkaTopics["NEGOTIATION_ACCEPTED"] = "escrow.negotiation.accepted";
    KafkaTopics["NEGOTIATION_REJECTED"] = "escrow.negotiation.rejected";
    KafkaTopics["COUPON_GENERATED"] = "escrow.coupon.generated";
    KafkaTopics["COUPON_USED"] = "escrow.coupon.used";
    KafkaTopics["CART_ITEM_ADDED"] = "escrow.cart.item.added";
    KafkaTopics["ORDER_CREATED"] = "escrow.order.created";
    KafkaTopics["ESCROW_FUNDS_LOCKED"] = "escrow.funds.locked";
    KafkaTopics["ESCROW_FUNDS_RELEASED"] = "escrow.funds.released";
    // Payments
    KafkaTopics["PAYMENT_INITIATED"] = "payment.initiated";
    KafkaTopics["PAYMENT_COMPLETED"] = "payment.completed";
    KafkaTopics["PAYMENT_FAILED"] = "payment.failed";
    // Logistics
    KafkaTopics["PACKAGE_GENERATED"] = "logistics.package.generated";
    KafkaTopics["PACKAGE_DEPOSITED"] = "logistics.package.deposited";
    KafkaTopics["PACKAGE_IN_TRANSIT"] = "logistics.package.in_transit";
    KafkaTopics["PACKAGE_DELIVERED"] = "logistics.package.delivered";
    // Users
    KafkaTopics["USER_REGISTERED"] = "user.registered";
    KafkaTopics["USER_VERIFIED"] = "user.verified";
    // Announcements
    KafkaTopics["ANNOUNCEMENT_PUBLISHED"] = "announcement.published";
    KafkaTopics["ANNOUNCEMENT_SOLD"] = "announcement.sold";
})(KafkaTopics || (exports.KafkaTopics = KafkaTopics = {}));
// Types d'événements pour les notifications
var NotificationEventTypes;
(function (NotificationEventTypes) {
    NotificationEventTypes["EMAIL"] = "email";
    NotificationEventTypes["SMS"] = "sms";
    NotificationEventTypes["PUSH"] = "push";
    NotificationEventTypes["SYSTEM"] = "system";
})(NotificationEventTypes || (exports.NotificationEventTypes = NotificationEventTypes = {}));
