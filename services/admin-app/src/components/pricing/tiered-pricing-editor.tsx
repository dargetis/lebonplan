'use client';

import React from 'react';
import { Category } from '@/models';
import {
  createTierId,
  normalizeTierRows,
  validateDefaultTiers,
} from './pricing-editor-utils';

type CategoryOverrideBase = {
  categoryId: string;
};

type DefaultTierBase = {
  id: string;
  minValueFcfa: number;
  maxValueFcfa: number | null;
};

type TierRow<TDefault extends DefaultTierBase, TOverride extends CategoryOverrideBase> = {
  default: TDefault;
  byCategory: TOverride[];
};

type TieredPricingEditorProps<
  TDefault extends DefaultTierBase,
  TOverride extends CategoryOverrideBase,
> = {
  title: string;
  tariffUnitLabel?: string;
  tiers: Array<TierRow<TDefault, TOverride>>;
  canEdit: boolean;
  categories: Category[];
  addTierLabel?: string;
  onChange: (tiers: Array<TierRow<TDefault, TOverride>>) => void;
  onValidationChange?: (errors: string[]) => void;
  createDefaultRow: () => TDefault;
  createOverrideRow: () => TOverride;
  renderDefaultFields: (
    row: TDefault,
    onChange: (next: TDefault) => void,
    disabled: boolean,
  ) => React.ReactNode;
  renderOverrideFields: (
    row: TOverride,
    onChange: (next: TOverride) => void,
    disabled: boolean,
  ) => React.ReactNode;
};

export function TieredPricingEditor<
  TDefault extends DefaultTierBase,
  TOverride extends CategoryOverrideBase,
>({
  title,
  tariffUnitLabel = 'selon type',
  tiers,
  canEdit,
  categories,
  addTierLabel = 'Ajouter une tranche',
  onChange,
  onValidationChange,
  createDefaultRow,
  createOverrideRow,
  renderDefaultFields,
  renderOverrideFields,
}: TieredPricingEditorProps<TDefault, TOverride>) {
  const safeTiers = Array.isArray(tiers) ? tiers : [];
  const tierOrderById = React.useMemo(() => {
    const orderMap = new Map<string, number>();
    normalizeTierRows(safeTiers).forEach((tier, index) => {
      orderMap.set(tier.default.id, index + 1);
    });
    return orderMap;
  }, [safeTiers]);

  const validationErrors = React.useMemo(
    () => validateDefaultTiers(safeTiers, title),
    [safeTiers, title],
  );

  React.useEffect(() => {
    onValidationChange?.(validationErrors);
  }, [onValidationChange, validationErrors]);

  const updateTier = (tierIndex: number, nextDefault: TDefault) => {
    onChange(
      safeTiers.map((tier, index) =>
        index === tierIndex
          ? {
              ...tier,
              default: nextDefault,
            }
          : tier,
      ),
    );
  };

  const updateOverride = (tierIndex: number, overrideIndex: number, nextOverride: TOverride) => {
    onChange(
      safeTiers.map((tier, index) =>
        index === tierIndex
          ? {
              ...tier,
              byCategory: (Array.isArray(tier.byCategory) ? tier.byCategory : []).map((override, currentIndex) =>
                currentIndex === overrideIndex ? nextOverride : override,
              ),
            }
          : tier,
      ),
    );
  };

  const addTier = () => {
    const previousMax = safeTiers.at(-1)?.default.maxValueFcfa;
    const nextMin = previousMax === null || previousMax === undefined ? 0 : previousMax;
    const nextDefault = createDefaultRow();

    onChange([
      ...safeTiers,
      {
        default: {
          ...nextDefault,
          id: createTierId(),
          minValueFcfa: nextMin,
          maxValueFcfa: nextMin + 1,
        },
        byCategory: [],
      },
    ]);
  };

  const deleteTier = (tierIndex: number) => {
    onChange(safeTiers.filter((_, index) => index !== tierIndex));
  };

  const addOverride = (tierIndex: number) => {
    onChange(
      safeTiers.map((tier, index) =>
        index === tierIndex
          ? {
              ...tier,
              byCategory: [...(Array.isArray(tier.byCategory) ? tier.byCategory : []), createOverrideRow()],
            }
          : tier,
      ),
    );
  };

  const deleteOverride = (tierIndex: number, overrideIndex: number) => {
    onChange(
      safeTiers.map((tier, index) =>
        index === tierIndex
          ? {
              ...tier,
              byCategory: (Array.isArray(tier.byCategory) ? tier.byCategory : []).filter((_, currentIndex) => currentIndex !== overrideIndex),
            }
          : tier,
      ),
    );
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-4">
        <div className="grid grid-cols-[64px_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1.6fr)_minmax(0,1.5fr)_minmax(220px,auto)] gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-base-content/50">
          <span>N°</span>
          <span>
            Valeur min
            <span className="ml-1 normal-case tracking-normal text-[10px] text-base-content/40">(FCFA)</span>
          </span>
          <span>
            Valeur max
            <span className="ml-1 normal-case tracking-normal text-[10px] text-base-content/40">(FCFA)</span>
          </span>
          <span>Categorie</span>
          <span>
            Tarif
            <span className="ml-1 normal-case tracking-normal text-[10px] text-base-content/40">
              ({tariffUnitLabel})
            </span>
          </span>
          <span>Actions</span>
        </div>

        {safeTiers.map((tier, tierIndex) => (
          <div key={tier.default.id} className="space-y-2 border-t border-base-200 pt-3 first:border-t-0 first:pt-0">
            <div className="grid grid-cols-[64px_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1.6fr)_minmax(0,1.5fr)_minmax(220px,auto)] gap-3">
              <div className="flex items-center">
                <span className="badge badge-outline badge-sm">
                  {tierOrderById.get(tier.default.id) ?? tierIndex + 1}
                </span>
              </div>
              <input
                className="input input-bordered w-full"
                type="number"
                min={0}
                value={tier.default.minValueFcfa}
                disabled={!canEdit}
                onChange={(event) =>
                  updateTier(tierIndex, {
                    ...tier.default,
                    minValueFcfa: Number(event.target.value),
                  })
                }
              />
              <div className="flex items-center gap-2">
                <input
                  className="input input-bordered w-full"
                  type="number"
                  min={0}
                  value={tier.default.maxValueFcfa ?? ''}
                  disabled={!canEdit || tier.default.maxValueFcfa === null}
                  placeholder="Illimite"
                  onChange={(event) =>
                    updateTier(tierIndex, {
                      ...tier.default,
                      maxValueFcfa:
                        event.target.value === '' ? null : Number(event.target.value),
                    })
                  }
                />
                <label className="label cursor-pointer gap-2">
                  <input
                    className="checkbox checkbox-sm"
                    type="checkbox"
                    checked={tier.default.maxValueFcfa === null}
                    disabled={!canEdit}
                    onChange={(event) =>
                      updateTier(tierIndex, {
                        ...tier.default,
                        maxValueFcfa: event.target.checked ? null : tier.default.minValueFcfa,
                      })
                    }
                  />
                  <span className="label-text text-xs">Illimite</span>
                </label>
              </div>
              <div className="grid grid-cols-[14px_minmax(0,1fr)] items-center gap-2">
                <div className="invisible">•</div>
                <select className="select select-bordered w-full" value="__all__" disabled>
                  <option value="__all__">Toutes les categories</option>
                </select>
              </div>
              <div>{renderDefaultFields(tier.default, (next) => updateTier(tierIndex, next), !canEdit)}</div>
              <div className="flex h-full flex-nowrap items-center gap-2">
                <button
                  className="btn btn-outline btn-sm whitespace-nowrap"
                  type="button"
                  disabled={!canEdit}
                  onClick={() => deleteTier(tierIndex)}
                >
                  Delete
                </button>
                <button
                  className="btn btn-primary btn-sm whitespace-nowrap"
                  type="button"
                  disabled={!canEdit}
                  onClick={() => addOverride(tierIndex)}
                >
                  Surcharger
                </button>
              </div>
            </div>

            {(Array.isArray(tier.byCategory) ? tier.byCategory : []).map((override, overrideIndex) => (
              <div
                key={`${tier.default.id}-${overrideIndex}`}
                className="grid grid-cols-[64px_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1.6fr)_minmax(0,1.5fr)_minmax(220px,auto)] gap-3"
              >
                <div />
                <div />
                <div />
                <div className="grid grid-cols-[14px_minmax(0,1fr)] items-center gap-2">
                  <div className="invisible">•</div>
                  <select
                    className="select select-bordered w-full"
                    value={override.categoryId}
                    disabled={!canEdit}
                    onChange={(event) =>
                      updateOverride(tierIndex, overrideIndex, {
                        ...override,
                        categoryId: event.target.value,
                      })
                    }
                  >
                    <option value="">Selectionner une categorie</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  {renderOverrideFields(
                    override,
                    (next) => updateOverride(tierIndex, overrideIndex, next),
                    !canEdit,
                  )}
                </div>
                <div className="flex h-full items-center">
                  <button
                    className="btn btn-outline btn-sm"
                    type="button"
                    disabled={!canEdit}
                    onClick={() => deleteOverride(tierIndex, overrideIndex)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <button
        className="btn btn-outline btn-sm"
        type="button"
        disabled={!canEdit}
        onClick={addTier}
      >
        + {addTierLabel}
      </button>

      {validationErrors.length > 0 ? (
        <div className="rounded-2xl border border-error/30 bg-error/10 p-4 text-sm text-error">
          <p className="font-semibold">Erreurs de validation</p>
          <ul className="mt-2 list-disc pl-5">
            {validationErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
