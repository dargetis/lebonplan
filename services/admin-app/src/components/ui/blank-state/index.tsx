// src/components/ui/blank-state/index.tsx
import React, { ReactNode } from 'react';
import { Button } from '../button';

interface BlankStateProps {
    icon: ReactNode;
    title: string;
    description: string;
    action?: {
        label: string;
        onClick: () => void;
    };
}

export const BlankState: React.FC<BlankStateProps> = ({
    icon,
    title,
    description,
    action,
}) => {
    return (
        <div className="px-4 py-12 text-center bg-white rounded-lg shadow">
            <div className="inline-flex items-center justify-center w-16 h-16 mb-4 text-blue-600 bg-blue-100 rounded-full">
                {icon}
            </div>
            <h3 className="mb-2 text-lg font-medium text-gray-900">{title}</h3>
            <p className="max-w-md mx-auto mb-6 text-sm text-gray-500">{description}</p>
            {action && (
                <Button variant="primary" onClick={action.onClick}>
                    {action.label}
                </Button>
            )}
        </div>
    );
};