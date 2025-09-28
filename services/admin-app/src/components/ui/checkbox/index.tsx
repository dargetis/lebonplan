// src/components/ui/checkbox/index.tsx
import React from 'react';

interface CheckboxProps {
    id: string;
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    className?: string;
    disabled?: boolean;
}

export const Checkbox: React.FC<CheckboxProps> = ({
    id,
    label,
    checked,
    onChange,
    className = '',
    disabled = false,
}) => {
    return (
        <div className={`flex items-center ${className}`}>
            <input
                id={id}
                type="checkbox"
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                disabled={disabled}
            />
            <label
                htmlFor={id}
                className={`ml-2 text-sm font-medium ${disabled ? 'text-gray-400' : 'text-gray-700'
                    }`}
            >
                {label}
            </label>
        </div>
    );
};