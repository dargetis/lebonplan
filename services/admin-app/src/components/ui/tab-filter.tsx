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
        <div className={`w-full overflow-x-auto pb-1 ${className}`}>
            <div className="join w-max min-w-full md:min-w-0">
                {options.map((option) => (
                    <input
                        key={option.key}
                        className={`join-item btn shrink-0 ${value === option.key ? 'btn-active' : ''}`}
                        type="radio"
                        name="options"
                        aria-label={option.label}
                        title={option.title || option.label}
                        onChange={() => onChange(option.key)}
                        checked={value === option.key}
                    />
                ))}
            </div>
        </div>
    );
};
