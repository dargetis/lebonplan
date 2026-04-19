"use client";

import React, { useCallback, useEffect, useState } from 'react';

export interface UnitOption {
  id: string;
  shortLabel: string;
  longLabel: string;
  factorToBase: number;
}

export interface QuantityWithUnitConfig {
  returnUnit: string;
  units: UnitOption[];
}

function getUnit(config: QuantityWithUnitConfig, unitId: string): UnitOption | undefined {
  return config.units.find((u) => u.id === unitId);
}

function valueToBase(value: number, unitId: string, config: QuantityWithUnitConfig): number {
  const u = getUnit(config, unitId);
  return u ? value * u.factorToBase : value;
}

function baseToValue(valueBase: number, unitId: string, config: QuantityWithUnitConfig): number {
  const u = getUnit(config, unitId);
  return u ? valueBase / u.factorToBase : valueBase;
}

function pickBestDisplayUnit(
  config: QuantityWithUnitConfig,
  valueInReturnUnit: number | null | undefined,
  defaultDisplayUnit?: string,
) {
  if (defaultDisplayUnit && getUnit(config, defaultDisplayUnit)) {
    return defaultDisplayUnit;
  }

  if (valueInReturnUnit == null || Number.isNaN(Number(valueInReturnUnit))) {
    return config.returnUnit;
  }

  const baseValue = valueToBase(Number(valueInReturnUnit), config.returnUnit, config);
  const sortedUnits = [...config.units].sort((a, b) => b.factorToBase - a.factorToBase);
  const bestUnit = sortedUnits.find((unit) => baseValue / unit.factorToBase >= 1);
  return bestUnit?.id ?? config.returnUnit;
}

export interface QuantityWithUnitInputProps {
  /** Config définie par la page (returnUnit + units avec shortLabel, longLabel, factorToBase). */
  config: QuantityWithUnitConfig;
  /** Valeur dans l'unité de retour (contrôlée). */
  value?: number | null;
  /** Appelé avec la valeur dans l'unité de retour, ou null si le champ est vide. */
  onChange: (valueInReturnUnit: number | null) => void;
  /** Nom du champ pour soumission formulaire (input hidden avec valeur en unité de retour). */
  name?: string;
  /** Label au-dessus du groupe. */
  label?: string;
  /** Texte ou nœud affiché sous le champ (ex. basé sur longLabel de l'unité sélectionnée). */
  renderBelowLabel?: (params: { longLabel: string; unitId: string; valueDisplay: number }) => React.ReactNode;
  /** Borne min, exprimée dans l'unité de retour (config.returnUnit). Convertie en unité affichée pour l'input. */
  min?: number;
  /** Borne max, exprimée dans l'unité de retour (config.returnUnit). Convertie en unité affichée pour l'input. */
  max?: number;
  step?: number;
  disabled?: boolean;
  placeholder?: string;
  required?: boolean;
  /** Unité affichée au chargement (id). Par défaut = config.returnUnit. */
  defaultDisplayUnit?: string;
  className?: string;
}

export const QuantityWithUnitInput: React.FC<QuantityWithUnitInputProps> = ({
  config,
  value = null,
  onChange,
  name,
  label,
  renderBelowLabel,
  min,
  max,
  step = 'any',
  disabled = false,
  placeholder,
  required = false,
  defaultDisplayUnit,
  className = '',
}) => {
  const returnUnitId = config.returnUnit;
  const defaultUnit = pickBestDisplayUnit(config, value, defaultDisplayUnit);
  const [unitDisplay, setUnitDisplay] = useState<string>(defaultUnit);
  const [valueDisplay, setValueDisplay] = useState<string>(() => {
    if (value == null || (typeof value === 'number' && Number.isNaN(value))) return '';
    const v = Number(value);
    const base = valueToBase(v, returnUnitId, config);
    const disp = baseToValue(base, defaultUnit, config);
    return disp.toString();
  });

  const valueInReturnUnit = useCallback((): number | '' => {
    const raw = valueDisplay.trim();
    if (raw === '') return '';
    const num = Number.parseFloat(raw);
    if (Number.isNaN(num)) return '';
    return baseToValue(valueToBase(num, unitDisplay, config), returnUnitId, config);
  }, [valueDisplay, unitDisplay, config, returnUnitId]);

  // Sync from parent value when it changes (e.g. reset form or load)
  useEffect(() => {
    const suggestedUnit = pickBestDisplayUnit(config, value, defaultDisplayUnit);
    setUnitDisplay((current) => (current === suggestedUnit ? current : suggestedUnit));
  }, [config, defaultDisplayUnit, value]);

  useEffect(() => {
    if (value == null) {
      setValueDisplay('');
      return;
    }
    const v = Number(value);
    if (Number.isNaN(v)) return;
    const base = valueToBase(v, returnUnitId, config);
    const disp = baseToValue(base, unitDisplay, config);
    setValueDisplay(disp.toString());
  }, [value, returnUnitId, config, unitDisplay]);

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setValueDisplay(raw);
    const num = Number.parseFloat(raw);
    if (raw.trim() === '' || Number.isNaN(num)) {
      onChange(null);
    } else {
      const inReturn = baseToValue(valueToBase(num, unitDisplay, config), returnUnitId, config);
      onChange(inReturn);
    }
  };

  const handleUnitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newUnitId = e.target.value;
    const raw = valueDisplay.trim();
    if (raw !== '') {
      const num = Number.parseFloat(raw);
      if (!Number.isNaN(num)) {
        const base = valueToBase(num, unitDisplay, config);
        const newDisplay = baseToValue(base, newUnitId, config);
        setValueDisplay(newDisplay.toString());
      }
    }
    setUnitDisplay(newUnitId);
  };

  const currentLongLabel = getUnit(config, unitDisplay)?.longLabel ?? unitDisplay;
  const currentValueDisplayNum = valueDisplay === '' ? 0 : Number.parseFloat(valueDisplay);

  // min/max sont en unité de retour : on les convertit en unité affichée pour l'input
  const minDisplay = min != null ? baseToValue(valueToBase(min, returnUnitId, config), unitDisplay, config) : undefined;
  const maxDisplay = max != null ? baseToValue(valueToBase(max, returnUnitId, config), unitDisplay, config) : undefined;

  return (
    <div className={`form-control w-full ${className}`}>
      {label != null && (
        <label className="label">
          <span className="label-text">{label}{required ? ' *' : ''}</span>
        </label>
      )}
      <div className="join w-full">
        <input
          type="number"
          inputMode="decimal"
          className="input input-bordered join-item flex-1 min-w-0"
          value={valueDisplay}
          onChange={handleNumberChange}
          min={minDisplay}
          max={maxDisplay}
          step={step}
          disabled={disabled}
          placeholder={placeholder}
          required={required}
          aria-label={label ?? 'Valeur'}
        />
        <select
          className="select select-bordered join-item w-auto shrink-0"
          value={unitDisplay}
          onChange={handleUnitChange}
          disabled={disabled}
          aria-label="Unité"
        >
          {config.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.shortLabel}
            </option>
          ))}
        </select>
      </div>
      {name != null && (() => {
        const v = valueInReturnUnit();
        return (
          <input
            type="hidden"
            name={name}
            value={v === '' ? '' : String(v)}
            readOnly
          />
        );
      })()}
      {renderBelowLabel != null && (
        <label className="label">
          <span className="label-text-alt">
            {renderBelowLabel({ longLabel: currentLongLabel, unitId: unitDisplay, valueDisplay: currentValueDisplayNum })}
          </span>
        </label>
      )}
    </div>
  );
};
