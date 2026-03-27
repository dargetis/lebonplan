import { StepHistoryItem } from '../repositories/delivery-step.repository';

export enum DeliveryStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export function resolveDeliveryStatusFromSteps(steps: StepHistoryItem[]): DeliveryStatus {
  if (steps.length === 0) {
    return DeliveryStatus.PENDING;
  }

  if (steps.some(step => step.status === 'failed')) {
    return DeliveryStatus.FAILED;
  }

  const hasActive = steps.some(step => step.status === 'active');
  const hasCompleted = steps.some(step => step.status === 'completed');
  const allFinalized = steps.every(step =>
    ['completed', 'failed', 'skipped'].includes(step.status)
  );
  const lastStep = steps[steps.length - 1];
  const buyerCompleted = lastStep?.recipientType === 'BUYER' && lastStep?.status === 'completed';

  if (allFinalized && buyerCompleted) {
    return DeliveryStatus.COMPLETED;
  }

  if (hasActive || hasCompleted) {
    return DeliveryStatus.IN_PROGRESS;
  }

  return DeliveryStatus.PENDING;
}
