'use client';

import React from 'react';
import { Category, RelayPointPricingRules } from '@/models';
import { DecimalInput } from './decimal-input';
import { TieredPricingEditor } from './tiered-pricing-editor';

type Props = {
  rules: RelayPointPricingRules;
  categories: Category[];
  canEdit: boolean;
  onChange: (rules: RelayPointPricingRules) => void;
  onValidationChange?: (errors: string[]) => void;
};

export const RelayPointPricingEditor: React.FC<Props> = ({
  rules,
  categories,
  canEdit,
  onChange,
  onValidationChange,
}) => (
  <TieredPricingEditor
    title="Pricing point relais"
    tariffUnitLabel="%"
    tiers={rules.tiers}
    canEdit={canEdit}
    categories={categories}
    onChange={(tiers) => onChange({ ...rules, tiers })}
    onValidationChange={onValidationChange}
    createDefaultRow={() => ({
      id: '',
      minValueFcfa: 0,
      maxValueFcfa: null,
      relayPercent: 0,
    })}
    createOverrideRow={() => ({
      categoryId: '',
      relayPercent: 0,
    })}
    renderDefaultFields={(row, setRow, disabled) => (
      <DecimalInput
        value={row.relayPercent}
        disabled={disabled}
        onCommit={(nextValue) =>
          setRow({ ...row, relayPercent: nextValue })
        }
      />
    )}
    renderOverrideFields={(row, setRow, disabled) => (
      <DecimalInput
        value={row.relayPercent}
        disabled={disabled}
        onCommit={(nextValue) =>
          setRow({ ...row, relayPercent: nextValue })
        }
      />
    )}
  />
);
