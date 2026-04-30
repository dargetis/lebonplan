'use client';

import React from 'react';
import { AnnouncementPricingRules, Category } from '@/models';
import { DecimalInput } from './decimal-input';
import { TieredPricingEditor } from './tiered-pricing-editor';

type Props = {
  rules: AnnouncementPricingRules;
  categories: Category[];
  canEdit: boolean;
  onChange: (rules: AnnouncementPricingRules) => void;
  onValidationChange?: (errors: string[]) => void;
};

export const AnnouncementPricingEditor: React.FC<Props> = ({
  rules,
  categories,
  canEdit,
  onChange,
  onValidationChange,
}) => {
  return (
    <div className="space-y-4">
      <TieredPricingEditor
        title="Pricing annonce"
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
          platformPercent: 0,
        })}
        createOverrideRow={() => ({
          categoryId: '',
          platformPercent: 0,
        })}
        renderDefaultFields={(row, setRow, disabled) => (
          <DecimalInput
            value={row.platformPercent}
            disabled={disabled}
            onCommit={(nextValue) =>
              setRow({ ...row, platformPercent: nextValue })
            }
          />
        )}
        renderOverrideFields={(row, setRow, disabled) => (
          <DecimalInput
            value={row.platformPercent}
            disabled={disabled}
            onCommit={(nextValue) =>
              setRow({ ...row, platformPercent: nextValue })
            }
          />
        )}
      />
    </div>
  );
};
