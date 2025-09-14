// src/components/ui/card/index.tsx
import React, { ReactNode } from 'react';

interface CardProps {
    title?: string;
    children: ReactNode;
    className?: string;
    actions?: ReactNode;
}

export const Card: React.FC<CardProps> = ({ title, children, className = '', actions }) => {
    return (
        <div className={`bg-white rounded-lg shadow overflow-hidden ${className}`}>
            {(title || actions) && (
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                    {title && <h3 className="text-lg font-medium text-gray-800">{title}</h3>}
                    {actions && <div className="flex space-x-2">{actions}</div>}
                </div>
            )}

            <div className="p-4">
                {children}
            </div>
        </div>
    );
};