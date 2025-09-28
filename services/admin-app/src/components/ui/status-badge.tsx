// src/components/ui/status-badge.tsx
import React from 'react';

type StatusType = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface StatusBadgeProps {
    type: StatusType;
    label: string;
    className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
    type,
    label,
    className = ''
}) => {
    // Map pour les classes DaisyUI en fonction du type de statut
    const statusClasses: Record<StatusType, string> = {
        success: 'badge-success',
        warning: 'badge-warning',
        error: 'badge-error',
        info: 'badge-info',
        neutral: 'badge-neutral',
    };

    return (
        <span
            className={`badge ${statusClasses[type]} ${className}`}
        >
            {label}
        </span>
    );
};