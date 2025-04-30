// Version à copier
// src/components/ui/search-bar.tsx
import React from 'react';
import { Search } from 'lucide-react';

interface SearchBarProps {
    placeholder?: string;
    value: string;
    onChange: (value: string) => void;
    onSearch?: () => void;
    className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
    placeholder = 'Rechercher',
    value,
    onChange,
    onSearch,
    className = '',
}) => {
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && onSearch) {
            onSearch();
        }
    };

    return (
        <div className={`relative w-full ${className}`}>
            <div className="w-full join">
                <input
                    type="text"
                    className="w-full input input-bordered join-item"
                    placeholder={placeholder}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                <button
                    className="btn btn-primary join-item"
                    onClick={onSearch}
                >
                    <Search size={20} />
                </button>
            </div>
        </div>
    );
};