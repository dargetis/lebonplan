'use client';

import React from 'react';
import { PaymentProviderPricingRules } from '@/models';
import { DecimalInput } from './decimal-input';

type Props = {
  rules: PaymentProviderPricingRules;
  canEdit: boolean;
  onChange: (rules: PaymentProviderPricingRules) => void;
};

export const PaymentProviderPricingEditor: React.FC<Props> = ({ rules, canEdit, onChange }) => {
  const providers = Array.isArray(rules.providers) ? rules.providers : [];
  const selectedProviders = new Set(providers.map((provider) => provider.provider));

  const updateProvider = (index: number, next: PaymentProviderPricingRules['providers'][number]) => {
    onChange({
      ...rules,
      providers: providers.map((provider, currentIndex) =>
        currentIndex === index ? next : provider,
      ),
    });
  };

  return (
    <div className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-4">
      <p className="text-xs text-base-content/70">
        Les frais de paiement definissent seulement le taux applique par provider. Le module metier
        decide ensuite qui paie ces frais.
      </p>
      <div className="grid gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-base-content/50 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(160px,auto)]">
        <span>Provider</span>
        <span>
          Frais paiement
          <span className="ml-1 normal-case tracking-normal text-[10px] text-base-content/40">
            (%)
          </span>
        </span>
        <span>Actions</span>
      </div>
      {providers.map((provider, index) => (
        <div key={`${provider.provider}-${index}`} className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(160px,auto)]">
          <select
            className="select select-bordered w-full"
            value={provider.provider}
            disabled={!canEdit}
            onChange={(event) =>
              updateProvider(index, { ...provider, provider: event.target.value as 'MOMO' | 'OM' })
            }
          >
            {(['MOMO', 'OM'] as const).map((providerOption) => {
              const isTakenInOtherRow =
                providerOption !== provider.provider && selectedProviders.has(providerOption);

              return (
                <option key={providerOption} value={providerOption} disabled={isTakenInOtherRow}>
                  {providerOption}
                </option>
              );
            })}
          </select>
          <DecimalInput
            value={provider.paymentPercent ?? 0}
            disabled={!canEdit}
            onCommit={(nextValue) =>
              updateProvider(index, {
                ...provider,
                paymentPercent: nextValue,
              })
            }
          />
          <button
            className="btn btn-outline btn-sm"
            type="button"
            disabled={!canEdit}
            onClick={() =>
              onChange({
                ...rules,
                providers: providers.filter((_, currentIndex) => currentIndex !== index),
              })
            }
          >
            Delete
          </button>
        </div>
      ))}
      <button
        className="btn btn-outline btn-sm"
        type="button"
        disabled={!canEdit || providers.length >= 2}
        onClick={() =>
          onChange({
            ...rules,
            providers: [
              ...providers,
              {
                provider: providers.some((provider) => provider.provider === 'MOMO') ? 'OM' : 'MOMO',
                paymentPercent: 0,
              },
            ],
          })
        }
      >
        + Ajouter un provider
      </button>
    </div>
  );
};
