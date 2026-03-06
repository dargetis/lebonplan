'use client';

import React from 'react';
import { Category, TransporterPricingRules } from '@/models';
import { TieredPricingEditor } from './tiered-pricing-editor';

type Props = {
  rules: TransporterPricingRules;
  categories: Category[];
  canEdit: boolean;
  onChange: (rules: TransporterPricingRules) => void;
  onValidationChange?: (errors: string[]) => void;
};

export const TransporterPricingEditor: React.FC<Props> = ({
  rules,
  categories,
  canEdit,
  onChange,
  onValidationChange,
}) => (
  <TieredPricingEditor
    title="Pricing transporteur"
    tariffUnitLabel="FCFA/Km"
    tiers={rules.tiers}
    canEdit={canEdit}
    categories={categories}
    onChange={(tiers) => onChange({ ...rules, tiers })}
    onValidationChange={onValidationChange}
    createDefaultRow={() => ({
      id: '',
      minValueFcfa: 0,
      maxValueFcfa: null,
      pricePerKmFcfa: 0,
    })}
    createOverrideRow={() => ({
      categoryId: '',
      pricePerKmFcfa: 0,
    })}
    renderDefaultFields={(row, setRow, disabled) => (
      <input
        className="input input-bordered w-full"
        type="number"
        min={0}
        value={row.pricePerKmFcfa}
        disabled={disabled}
        onChange={(event) => setRow({ ...row, pricePerKmFcfa: Number(event.target.value) })}
      />
    )}
    renderOverrideFields={(row, setRow, disabled) => (
      <input
        className="input input-bordered w-full"
        type="number"
        min={0}
        value={row.pricePerKmFcfa}
        disabled={disabled}
        onChange={(event) => setRow({ ...row, pricePerKmFcfa: Number(event.target.value) })}
      />
    )}
  />
);
