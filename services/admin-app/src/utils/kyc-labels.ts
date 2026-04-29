import type { KycDocumentReviewStatus, KycStatus } from '@/models';

export const KYC_STATUS_LABELS: Record<KycStatus, string> = {
  pending: 'En attente',
  approved: 'Validé',
  rejected: 'Rejeté',
  exempt: 'Activé via agence',
};

export const KYC_DOCUMENT_STATUS_LABELS: Record<KycDocumentReviewStatus, string> = {
  pending: 'En attente',
  approved: 'Validé',
  rejected: 'Rejeté',
};

export function kycStatusBadgeType(status: KycStatus): 'success' | 'error' | 'warning' | 'info' {
  if (status === 'approved') return 'success';
  if (status === 'exempt') return 'info';
  if (status === 'rejected') return 'error';
  return 'warning';
}

export function kycStatusBadgeClass(status: KycStatus): string {
  if (status === 'approved') return 'badge-success';
  if (status === 'exempt') return 'badge-info';
  if (status === 'rejected') return 'badge-error';
  return 'badge-warning';
}
