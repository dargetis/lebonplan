'use client';

import { PricingDefaultTier } from '@/models';

export const createTierId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `tier-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

export const parseDecimalInput = (value: string, fallback = 0): number => {
  const normalized = value.trim().replace(',', '.');
  if (normalized.length === 0) {
    return fallback;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const isValidDecimalDraftInput = (value: string): boolean => {
  return isValidDecimalDraftInputWithScale(value, 2);
};

export const isValidDecimalDraftInputWithScale = (
  value: string,
  maxDecimals: number,
): boolean => {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return true;
  }

  const normalizedScale = Number.isInteger(maxDecimals) && maxDecimals >= 0 ? maxDecimals : 0;
  const decimalPart = normalizedScale > 0 ? `{0,${normalizedScale}}` : `{0,0}`;
  const pattern = new RegExp(`^\\d+(?:[.,]\\d${decimalPart})?$`);
  return pattern.test(trimmed);
};

export const normalizeTierRows = <TRow extends { default: PricingDefaultTier }>(
  tiers: TRow[] = [],
): TRow[] =>
  [...tiers]
    .map((tier) => ({
      ...tier,
      default: {
        ...tier.default,
        id: typeof tier.default.id === 'string' && tier.default.id.trim().length > 0
          ? tier.default.id
          : createTierId(),
      },
    }))
    .sort((left, right) => {
      if (left.default.minValueFcfa !== right.default.minValueFcfa) {
        return left.default.minValueFcfa - right.default.minValueFcfa;
      }

      if (left.default.maxValueFcfa === null) {
        return 1;
      }

      if (right.default.maxValueFcfa === null) {
        return -1;
      }

      if (left.default.maxValueFcfa !== right.default.maxValueFcfa) {
        return left.default.maxValueFcfa - right.default.maxValueFcfa;
      }

      return left.default.id.localeCompare(right.default.id);
    });

export const validateDefaultTiers = (
  tiers: Array<{ default: PricingDefaultTier }> = [],
  scopeLabel: string,
): string[] => {
  const sortedTiers = normalizeTierRows(tiers);

  if (sortedTiers.length === 0) {
    return [`${scopeLabel}: au moins une tranche est requise.`];
  }

  const errors: string[] = [];
  let expectedMin = 0;
  let unlimitedSeen = false;

  sortedTiers.forEach((tier, index) => {
    const row = tier.default;

    if (index === 0 && row.minValueFcfa !== 0) {
      errors.push(`${scopeLabel}: la premiere tranche doit commencer a 0.`);
    }

    if (row.minValueFcfa !== expectedMin) {
      errors.push(
        `${scopeLabel}: la tranche ${index + 1} doit commencer a ${expectedMin}.`,
      );
    }

    if (row.maxValueFcfa !== null && row.maxValueFcfa <= row.minValueFcfa) {
      errors.push(
        `${scopeLabel}: la tranche ${index + 1} doit avoir un max strictement superieur au min.`,
      );
    }

    if (unlimitedSeen) {
      errors.push(
        `${scopeLabel}: aucune tranche ne peut apparaitre apres une tranche illimitee.`,
      );
    }

    if (row.maxValueFcfa === null) {
      unlimitedSeen = true;
    } else {
      expectedMin = row.maxValueFcfa;
    }
  });

  if (!unlimitedSeen) {
    errors.push(`${scopeLabel}: la derniere tranche doit etre illimitee.`);
  }

  return errors;
};
