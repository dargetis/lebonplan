'use client';

import React from 'react';
import { isValidDecimalDraftInputWithScale, parseDecimalInput } from './pricing-editor-utils';

type DecimalInputProps = {
  value: number;
  disabled?: boolean;
  onCommit: (value: number) => void;
  className?: string;
  maxDecimals?: number;
};

export const DecimalInput: React.FC<DecimalInputProps> = ({
  value,
  disabled = false,
  onCommit,
  className = 'input input-bordered w-full',
  maxDecimals = 2,
}) => {
  const [draftValue, setDraftValue] = React.useState<string>(String(value));
  const [isFocused, setIsFocused] = React.useState(false);

  React.useEffect(() => {
    if (!isFocused) {
      setDraftValue(String(value));
    }
  }, [isFocused, value]);

  const trimmed = draftValue.trim();
  const isValid = isValidDecimalDraftInputWithScale(trimmed, maxDecimals);
  const inputClassName = `${className} ${trimmed.length > 0 && !isValid ? 'input-error' : ''}`.trim();
  const pattern =
    maxDecimals > 0 ? `^\\d+(?:[.,]\\d{0,${maxDecimals}})?$` : '^\\d+$';
  const example =
    maxDecimals > 0 ? `1,${'2'.repeat(Math.min(maxDecimals, 2))}` : '1';

  return (
    <div className="w-full">
      <input
        className={inputClassName}
        type="text"
        inputMode="decimal"
        pattern={pattern}
        value={draftValue}
        disabled={disabled}
        onFocus={() => setIsFocused(true)}
        onChange={(event) => setDraftValue(event.target.value)}
        onBlur={(event) => {
          setIsFocused(false);
          const nextRawValue = event.currentTarget.value.trim();

          if (!isValidDecimalDraftInputWithScale(nextRawValue, maxDecimals)) {
            return;
          }

          onCommit(parseDecimalInput(nextRawValue, value));
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.currentTarget.blur();
          }
        }}
      />
      {trimmed.length > 0 && !isValid ? (
        <p className="mt-1 text-xs text-error">
          Format attendu: nombre positif, max {maxDecimals} decimale
          {maxDecimals > 1 ? 's' : ''} (ex: {example})
        </p>
      ) : null}
    </div>
  );
};
