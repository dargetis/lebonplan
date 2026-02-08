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
            <div className={`modal-box flex flex-col max-h-[90vh] p-0 ${sizeClasses[size]} ${className}`}>
                <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                    <h3 className="text-lg font-bold">{title}</h3>
                    <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                    {children}
                </div>
                {footer && (
                    <div className="flex-none border-t border-base-300 px-6 py-4">
                        <div className="modal-action mt-0">{footer}</div>
                    </div>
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