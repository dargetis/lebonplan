// src/components/ui/radio/index.tsx
import React from 'react';

interface RadioOption {
    value: string;
    label: string;
}

interface RadioGroupProps {
    name: string;
    options: RadioOption[];
    value: string;
    onChange: (value: string) => void;
    className?: string;
    disabled?: boolean;
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
    name,
    options,
    value,
    onChange,
    className = '',
    disabled = false,
}) => {
    return (
        <div className={`space-y-2 ${className}`}>
            {options.map((option) => (
                <div key={option.value} className="flex items-center">
                    <input
                        id={`${name}-${option.value}`}
                        name={name}
                        type="radio"
                        className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        value={option.value}
                        checked={value === option.value}
                        onChange={() => onChange(option.value)}
                        disabled={disabled}
                    />
                    <label
                        htmlFor={`${name}-${option.value}`}
                        className={`ml-2 text-sm font-medium ${disabled ? 'text-gray-400' : 'text-gray-700'
                            }`}
                    >
                        {option.label}
                    </label>
                </div>
            ))}
        </div>
    );
};