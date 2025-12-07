import React from 'react';

type Option = {
    key: string;
    label: string;
    title?: string; // Tooltip au survol
};

type TabFilterProps = {
    options: Option[];
    value: string;
    className?: string;
    onChange: (value: string) => void;
};

export const TabFilter: React.FC<TabFilterProps> = ({
    options,
    value,
    onChange,
    className = '',
}) => {
    return (
        <div className={`join ${className}`}>
            {options.map((option) => (
                <input
                    key={option.key}
                    className={`join-item btn ${value === option.key ? 'btn-active' : ''}`}
                    type="radio"
                    name="options"
                    aria-label={option.label}
                    title={option.title || option.label}
                    onChange={() => onChange(option.key)}
                    checked={value === option.key}
                />
            ))}
        </div>
    );
};
