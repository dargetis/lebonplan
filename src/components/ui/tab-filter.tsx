// src/components/ui/tab-filter.tsx
import React from 'react';

interface TabOption {
    key: string;
    label: string;
}

interface TabFilterProps {
    options: TabOption[];
    value: string;
    onChange: (value: string) => void;
    className?: string;
}

export const TabFilter: React.FC<TabFilterProps> = ({
    options,
    value,
    onChange,
    className = '',
}) => {
    return (
        <div className={`tabs ${className}`}>
            {options.map((option) => (
                <button
                    key={option.key}
                    className={`tab tab-bordered ${value === option.key
                            ? 'tab-active'
                            : ''
                        }`}
                    onClick={() => onChange(option.key)}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
};