/**
 * @lebonplan/shared-ynote - Y-Note Payment Provider SDK
 * 
 * Unified SDK for Orange Money and MTN MoMo payment integration via Y-Note
 */

// Common types and utilities
export * from './common/types';
export * from './common/http-client';

// Orange Money provider
export * from './om';

// MTN MoMo provider  
export * from './momo';

// Re-export main clients for convenience
export { OMPaymentClient } from './om/payment/om-payment-client';
export { MoMoPaymentClient } from './momo/payment/momo-payment-client';
export { OMPayoutClient } from './om/payout/om-payout-client';
export { MoMoPayoutClient } from './momo/payout/momo-payout-client';
