/**
 * Common types and interfaces for Y-Note payment integration
 */

import { TransportedHttpSnapshot } from '@lebonplan/shared-http';

export interface YNoteConfig {
  apiUrl: string;
  customerKey: string;
  customerSecret: string;
  clientId?: string;
  clientSecret?: string;
  timeout?: number;
}

export interface PaymentRequest {
  amount: number; // Montant en centimes XAF
  phoneNumber: string; // Numéro normalisé (9 chiffres)
  callbackUrl: string; // URL webhook pour les notifications
  orderId: string; // ID de la commande pour référence
  description?: string; // Description optionnelle
}

export interface PaymentResponse {
  paymentToken: string; // Token unique Y-Note
  paymentUrl: string; // URL de redirection utilisateur
  externalPaymentId?: string; // ID optionnel côté Y-Note
  transactionId?: string; // ID de transaction
  status: 'pending' | 'processing' | 'success' | 'failed';
  message?: string; // Message d'état (inclut la raison d'échec si applicable)
  raw?: TransportedHttpSnapshot;
}

export interface PayoutRequest {
  amount: number; // Montant en centimes XAF
  phoneNumber: string; // Numéro destinataire
  orderId: string; // Référence de commande
  transactionCode: string; // Code unique par transaction (UUID) — obligatoire depuis mai 2026
  description?: string; // Description du payout
  callbackUrl?: string; // URL webhook optionnelle pour les updates asynchrones
  recipientName?: string; // Nom complet optionnel du bénéficiaire
}

export interface PayoutResponse {
  payoutId: string; // ID unique du payout
  externalPayoutId?: string; // ID optionnel côté provider/Paynote
  transactionId?: string; // ID de transaction
  status: 'pending' | 'processing' | 'success' | 'failed';
  message?: string; // Message d'état
  raw?: TransportedHttpSnapshot;
}

export interface YNoteError {
  code: string;
  message: string;
  details?: any;
  statusCode?: number;
  raw?: TransportedHttpSnapshot;
}

export class YNoteException extends Error {
  constructor(
    public readonly error: YNoteError,
    message?: string
  ) {
    super(message || error.message);
    this.name = 'YNoteException';
  }
}

export type Provider = 'orange_money' | 'mtn_momo';
export type OperationType = 'payment' | 'payout';

/**
 * Interface de logger minimal compatible avec LoggerService de shared-logging.
 * Permet d'injecter le logger du service appelant sans couplage direct.
 */
export interface YNoteLogger {
  info(message: string, meta?: Record<string, unknown>): void;
  error(message: string, error?: Error | null, meta?: Record<string, unknown>): void;
  debug?(message: string, meta?: Record<string, unknown>): void;
}

export interface YNoteClientOptions {
  timeout?: number; // Timeout en ms (défaut: 30000)
  retries?: number; // Nombre de tentatives (défaut: 3)
  retryDelay?: number; // Délai entre tentatives en ms (défaut: 1000)
  enableLogging?: boolean; // Activer les logs HTTP détaillés (défaut: false)
  correlationId?: string; // ID de corrélation pour le suivi des requêtes
  logger?: YNoteLogger; // Logger du service appelant (optionnel, fallback console)
}
