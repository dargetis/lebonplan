'use client';

import React from 'react';
import { AgencyRoutePricingRules, Category } from '@/models';
import { DecimalInput } from './decimal-input';
import { TieredPricingEditor } from './tiered-pricing-editor';
import { RouteCitySelector } from './route-city-selector';

type RouteValue = AgencyRoutePricingRules['routes'][number];

type Props = {
  value: RouteValue;
  routeLabel: string;
  categories: Category[];
  canEdit: boolean;
  onChange: (nextValue: RouteValue) => void;
  onValidationChange?: (errors: string[]) => void;
};

export const RouteTabFormGroup: React.FC<Props> = ({
  value,
  routeLabel,
  categories,
  canEdit,
  onChange,
  onValidationChange,
}) => {
  return (
    <div className="space-y-4">
      <div className="grid gap-4">
        <RouteCitySelector
          routeKey={value.routeKey}
          disabled={!canEdit}
          onRouteKeyChange={(nextRouteKey) =>
            onChange({
              ...value,
              routeKey: nextRouteKey,
            })
          }
        />
      </div>

      <TieredPricingEditor
        title={`Tarification agence · ${routeLabel}`}
        tariffUnitLabel="%"
        tiers={value.tiers}
        canEdit={canEdit}
        categories={categories}
        onChange={(tiers) =>
          onChange({
            ...value,
            tiers,
          })
        }
        onValidationChange={onValidationChange}
        createDefaultRow={() => ({
          id: '',
          minValueFcfa: 0,
          maxValueFcfa: null,
          agencyPercent: 0,
        })}
        createOverrideRow={() => ({
          categoryId: '',
          agencyPercent: 0,
        })}
        renderDefaultFields={(row, setRow, disabled) => (
          <DecimalInput
            value={row.agencyPercent}
            disabled={disabled}
            onCommit={(nextValue) => setRow({ ...row, agencyPercent: nextValue })}
          />
        )}
        renderOverrideFields={(row, setRow, disabled) => (
          <DecimalInput
            value={row.agencyPercent}
            disabled={disabled}
            onCommit={(nextValue) => setRow({ ...row, agencyPercent: nextValue })}
          />
        )}
      />
    </div>
  );
};
