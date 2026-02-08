// src/components/ui/dropdown/index.tsx
import React, { useState, useRef, useEffect, ReactNode } from 'react';
import { ArrowDown } from 'lucide-react';

export interface DropdownOption {
    value: string;
    label: string;
    icon?: ReactNode;
}

interface DropdownProps {
    options: DropdownOption[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
}

export const Dropdown: React.FC<DropdownProps> = ({
    options,
    value,
    onChange,
    placeholder = 'Sélectionner...',
    className = '',
    disabled = false,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Fermer le dropdown en cas de clic en dehors
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Trouver l'option sélectionnée
    const selectedOption = options.find(option => option.value === value);

    // Gérer le clic sur une option
    const handleOptionClick = (optionValue: string) => {
        onChange(optionValue);
        setIsOpen(false);
    };

    return (
        <div className={`relative ${className}`} ref={dropdownRef}>
            <button
                type="button"
                className={`w-full flex items-center justify-between px-4 py-2 rounded-md border border-gray-300 shadow-sm bg-white text-sm text-gray-700 hover:bg-gray-50 focus:outline-none ${disabled ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
            >
                <span className="block truncate">
                    {selectedOption ? (
                        <div className="flex items-center">
                            {selectedOption.icon && <span className="mr-2">{selectedOption.icon}</span>}
                            {selectedOption.label}
                        </div>
                    ) : (
                        placeholder
                    )}
                </span>
                <ArrowDown
                    className={`h-5 w-5 text-gray-400 transform transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            {isOpen && (
                <div className="absolute z-10 w-full mt-1 overflow-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 bg-white rounded-md shadow-lg max-h-60 ring-1 ring-black ring-opacity-5">
                    <ul
                        className="py-1 text-sm text-gray-700"
                        role="listbox"
                    >
                        {options.map((option) => (
                            <li
                                key={option.value}
                                className={`flex items-center px-4 py-2 cursor-pointer hover:bg-gray-100 ${value === option.value ? 'bg-blue-50 text-blue-600' : ''
                                    }`}
                                role="option"
                                aria-selected={value === option.value}
                                onClick={() => handleOptionClick(option.value)}
                            >
                                {option.icon && <span className="mr-2">{option.icon}</span>}
                                {option.label}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};