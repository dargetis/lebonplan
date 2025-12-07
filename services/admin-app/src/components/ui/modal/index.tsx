// Version à copier
// src/components/ui/modal/index.tsx
import React, { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
}

export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    footer,
    size = 'md',
    className = '',
}) => {
    if (!isOpen) return null;

    // Map pour les classes de largeur
    const sizeClasses: Record<string, string> = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
    };

    return (
        <div className="modal modal-open" style={{ zIndex: 50 }}>
            <div className={`modal-box ${sizeClasses[size]} ${className}`}>
                {/* En-tête */}
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold">{title}</h3>
                    <button
                        className="btn btn-sm btn-circle btn-ghost"
                        onClick={onClose}
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Corps */}
                <div className="my-4">{children}</div>

                {/* Pied */}
                {footer && (
                    <div className="modal-action">{footer}</div>
                )}
            </div>

            {/* Arrière-plan */}
            <div
                className="modal-backdrop bg-base-200/80"
                onClick={onClose}
            ></div>
        </div>
    );
};