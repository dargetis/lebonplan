'use client';

import React from 'react';
import { AgencyRoutePricingRules, Category } from '@/models';
import { normalizeSymmetricRouteKey } from '@lebonplan/shared-pricing';
import { DecimalInput } from './decimal-input';
import { TieredPricingEditor } from './tiered-pricing-editor';

type Props = {
  rules: AgencyRoutePricingRules;
  categories: Category[];
  canEdit: boolean;
  onChange: (rules: AgencyRoutePricingRules) => void;
  onValidationChange?: (errors: string[]) => void;
};

const PACKAGE_TYPES: AgencyRoutePricingRules['packageTypes'][number]['packageType'][] = [
  'FRAGILE',
  'HEAVY',
  'BULKY',
];

export const AgencyRoutePricingEditor: React.FC<Props> = ({
  rules,
  categories,
  canEdit,
  onChange,
  onValidationChange,
}) => {
  const [activePackageType, setActivePackageType] =
    React.useState<AgencyRoutePricingRules['packageTypes'][number]['packageType']>('FRAGILE');

  React.useEffect(() => {
    const nextActive =
      rules.packageTypes.find((packageType) => packageType.packageType === activePackageType)?.packageType ??
      rules.packageTypes[0]?.packageType ??
      'FRAGILE';
    setActivePackageType(nextActive);
  }, [activePackageType, rules.packageTypes]);

  const packageTypes = PACKAGE_TYPES.map((packageType) => {
    const existing = rules.packageTypes.find((entry) => entry.packageType === packageType);
    return existing ?? { packageType, tiers: [] };
  });

  const activePackage = packageTypes.find((entry) => entry.packageType === activePackageType) ?? packageTypes[0];

  return (
    <div className="space-y-4">
      <div className="grid gap-4">
        <label className="form-control">
          <span className="label-text mb-2 font-semibold">Itineraire</span>
          <input
            className="input input-bordered w-full"
            value={rules.routeKey}
            disabled={!canEdit}
            onChange={(event) => {
              const nextRouteKey = event.target.value;

              if (!nextRouteKey.trim()) {
                onChange({ ...rules, routeKey: '' });
                return;
              }

              try {
                onChange({ ...rules, routeKey: normalizeSymmetricRouteKey(nextRouteKey) });
              } catch {
                onChange({ ...rules, routeKey: nextRouteKey.toLowerCase() });
              }
            }}
          />
        </label>
      </div>

      <div className="tabs tabs-boxed w-fit bg-base-200 p-1">
        {PACKAGE_TYPES.map((packageType) => (
          <button
            key={packageType}
            className={`tab px-4 ${activePackageType === packageType ? 'tab-active' : ''}`}
            type="button"
            onClick={() => setActivePackageType(packageType)}
          >
            {packageType}
          </button>
        ))}
      </div>

      <TieredPricingEditor
        title={`Pricing agence ${activePackage.packageType}`}
        tariffUnitLabel="%"
        tiers={activePackage.tiers}
        canEdit={canEdit}
        categories={categories}
        onChange={(tiers) =>
          onChange({
            ...rules,
            packageTypes: packageTypes.map((entry) =>
              entry.packageType === activePackage.packageType ? { ...entry, tiers } : entry,
            ),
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
            onCommit={(nextValue) =>
              setRow({ ...row, agencyPercent: nextValue })
            }
          />
        )}
        renderOverrideFields={(row, setRow, disabled) => (
          <DecimalInput
            value={row.agencyPercent}
            disabled={disabled}
            onCommit={(nextValue) =>
              setRow({ ...row, agencyPercent: nextValue })
            }
          />
        )}
      />
    </div>
  );
};
