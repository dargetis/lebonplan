// Version à copier
// src/components/ui/pagination/index.tsx
import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
    current: number;
    total: number;
    pageSize: number;
    onChange: (page: number) => void;
    className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
    current,
    total,
    pageSize,
    onChange,
    className = '',
}) => {
    // Calcul du nombre total de pages
    const totalPages = Math.ceil(total / pageSize);

    // Ne rien afficher s'il n'y a qu'une seule page
    if (totalPages <= 1) {
        return null;
    }

    // Affichage du résumé de pagination
    const startItem = (current - 1) * pageSize + 1;
    const endItem = Math.min(current * pageSize, total);

    return (
        <div className={`flex flex-col md:flex-row items-center justify-between mt-4 ${className}`}>
            <div className="mb-4 text-sm text-base-content/70 md:mb-0">
                Affichage de <span className="font-medium">{startItem}</span> à{' '}
                <span className="font-medium">{endItem}</span> sur{' '}
                <span className="font-medium">{total}</span> éléments
            </div>

            <div className="join">
                <button
                    className="join-item btn"
                    onClick={() => onChange(Math.max(1, current - 1))}
                    disabled={current === 1}
                >
                    <ChevronLeft size={18} />
                </button>

                {/* Première page */}
                {current > 3 && (
                    <>
                        <button
                            className="join-item btn"
                            onClick={() => onChange(1)}
                        >
                            1
                        </button>

                        {current > 4 && (
                            <button className="join-item btn btn-disabled">...</button>
                        )}
                    </>
                )}

                {/* Pages autour de la page courante */}
                {Array.from({ length: Math.min(5, totalPages) })
                    .map((_, i) => {
                        let pageNum;

                        if (totalPages <= 5) {
                            // Moins de 5 pages, afficher toutes les pages
                            pageNum = i + 1;
                        } else if (current <= 3) {
                            // Près du début, afficher les 5 premières pages
                            pageNum = i + 1;
                        } else if (current >= totalPages - 2) {
                            // Près de la fin, afficher les 5 dernières pages
                            pageNum = totalPages - 4 + i;
                        } else {
                            // Au milieu, afficher 2 pages avant et 2 pages après
                            pageNum = current - 2 + i;
                        }

                        // Vérifier que la page est dans la plage valide
                        if (pageNum <= 0 || pageNum > totalPages) {
                            return null;
                        }

                        return (
                            <button
                                key={pageNum}
                                className={`join-item btn ${pageNum === current ? 'btn-active' : ''}`}
                                onClick={() => onChange(pageNum)}
                            >
                                {pageNum}
                            </button>
                        );
                    })
                    .filter(Boolean)}

                {/* Dernière page */}
                {current < totalPages - 2 && (
                    <>
                        {current < totalPages - 3 && (
                            <button className="join-item btn btn-disabled">...</button>
                        )}

                        <button
                            className="join-item btn"
                            onClick={() => onChange(totalPages)}
                        >
                            {totalPages}
                        </button>
                    </>
                )}

                <button
                    className="join-item btn"
                    onClick={() => onChange(Math.min(totalPages, current + 1))}
                    disabled={current === totalPages}
                >
                    <ChevronRight size={18} />
                </button>
            </div>
        </div>
    );
};