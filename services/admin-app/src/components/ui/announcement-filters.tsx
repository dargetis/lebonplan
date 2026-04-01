"use client";

import React, { useState, useCallback } from 'react';
import { useCustom } from '@refinedev/core';
import { ANNOUNCEMENTS_SERVICE_URL } from '@/config/services';
import { Tree, type NodeRendererProps } from 'react-arborist';

/**
 * Formate un montant : plein pour les petits, K/M seulement pour les gros (précision conservée).
 * - < 100 000 : affichage complet (ex. 50 000)
 * - ≥ 100 000 et < 1 M : en K (ex. 870 K)
 * - ≥ 1 M : en M (ex. 1 M, 1.5 M)
 */
function formatCompactPrice(value: number): string {
    if (value >= 1_000_000) {
        const m = value / 1_000_000;
        return m % 1 === 0 ? `${m} M` : `${m.toFixed(1)} M`;
    }
    if (value >= 100_000) {
        const k = value / 1_000;
        return k % 1 === 0 ? `${k} K` : `${k.toFixed(1)} K`;
    }
    return value.toLocaleString('fr-FR');
}

export interface AnnouncementFilters {
    keyword?: string;
    categoryIds?: string[];
    condition?: string[];
    minPrice?: number;
    maxPrice?: number;
    sortBy?: 'date' | 'price';
    sortOrder?: 'asc' | 'desc';
}

interface AnnouncementFiltersProps {
    onFiltersChange: (filters: Partial<AnnouncementFilters>) => void;
    initialFilters?: Partial<AnnouncementFilters>;
    /** Appelé après réinitialisation des filtres (pour déclencher un refetch côté parent). */
    onReset?: () => void;
}

interface Category {
    id: string;
    name: string;
    description?: string;
    parentId?: string;
    children?: Category[];
}

export const AnnouncementFilters: React.FC<AnnouncementFiltersProps> = ({
    onFiltersChange,
    initialFilters = {},
    onReset,
}) => {
    const DEFAULT_MAX_PRICE = 10_000_000;

    const [filters, setFilters] = useState<AnnouncementFilters>({
        categoryIds: [],
        condition: [],
        minPrice: 0,
        maxPrice: DEFAULT_MAX_PRICE,
        sortBy: 'date',
        sortOrder: 'desc',
        ...initialFilters,
    });

    // Charger les catégories
    const { result: categoriesResult } = useCustom<Category[]>({
        url: `${ANNOUNCEMENTS_SERVICE_URL}/categories`,
        method: 'get',
    });

    // Fonction pour aplatir l'arbre de catégories (racines + enfants)
    const flattenCategories = (cats: Category[]): Category[] => {
        const flattened: Category[] = [];
        cats.forEach(cat => {
            flattened.push(cat);
            if (cat.children && cat.children.length > 0) {
                flattened.push(...flattenCategories(cat.children));
            }
        });
        return flattened;
    };

    // L'API retourne un arbre de catégories (racines avec enfants)
    const rawCategories = categoriesResult?.data ?? categoriesResult;
    const categoriesTree = Array.isArray(rawCategories) ? rawCategories : [];

    // Ne jamais appeler onFiltersChange à l'intérieur de setState (évite "Cannot update component while rendering another")
    const updateFilters = useCallback(
        (updates: Partial<AnnouncementFilters>) => {
            setFilters((prev) => ({ ...prev, ...updates }));
            queueMicrotask(() => onFiltersChange(updates));
        },
        [onFiltersChange]
    );

    const handleCategoryToggle = useCallback(
        (categoryId: string) => {
            setFilters((prev) => {
                const currentIds = prev.categoryIds || [];
                const newIds = currentIds.includes(categoryId)
                    ? currentIds.filter((id) => id !== categoryId)
                    : [...currentIds, categoryId];
                queueMicrotask(() => onFiltersChange({ categoryIds: newIds }));
                return { ...prev, categoryIds: newIds };
            });
        },
        [onFiltersChange]
    );

    // Rendu d'un nœud avec checkbox (react-arborist) : cocher parent ou enfant sans conflit avec expand/collapse
    const CategoryTreeNode = useCallback(
        function CategoryTreeNode({ node, style }: NodeRendererProps<Category>) {
            const categoryId = node.data.id;
            const isChecked = filters.categoryIds?.includes(categoryId) ?? false;
            const hasChildren = node.isInternal;
            const expandIcon = hasChildren ? (node.isOpen ? '▼' : '▶') : null;

            return (
                <div
                    style={style}
                    className="flex items-center gap-2 py-1 pr-1 text-xs hover:bg-base-200/50 rounded"
                >
                    <button
                        type="button"
                        className="flex items-center justify-center w-5 h-5 shrink-0 btn btn-ghost btn-xs"
                        onClick={(e) => {
                            e.stopPropagation();
                            node.toggle();
                        }}
                        aria-label={node.isOpen ? 'Replier' : 'Déplier'}
                    >
                        {expandIcon ?? <span className="w-3" />}
                    </button>
                    <label className="flex gap-2.5 cursor-pointer items-center flex-1 min-w-0">
                        <input
                            type="checkbox"
                            className="checkbox checkbox-xs shrink-0"
                            checked={isChecked}
                            onChange={() => handleCategoryToggle(categoryId)}
                            onClick={(e) => e.stopPropagation()}
                        />
                        <span className="truncate">{node.data.name}</span>
                    </label>
                </div>
            );
        },
        [filters.categoryIds, handleCategoryToggle]
    );

    const handleConditionToggle = (condition: string) => {
        const currentConditions = filters.condition || [];
        const newConditions = currentConditions.includes(condition)
            ? currentConditions.filter(c => c !== condition)
            : [...currentConditions, condition];
        updateFilters({ condition: newConditions });
    };

    const handleSortChange = (sortBy: 'date' | 'price', sortOrder: 'asc' | 'desc') => {
        updateFilters({ sortBy, sortOrder });
    };

    const handlePriceRangeChange = (min: number, max: number) => {
        updateFilters({ minPrice: min, maxPrice: max });
    };

    const clearFilters = () => {
        const cleared: AnnouncementFilters = {
            categoryIds: [],
            condition: [],
            minPrice: 0,
            maxPrice: DEFAULT_MAX_PRICE,
            sortBy: 'date' as const,
            sortOrder: 'desc' as const,
        };
        setFilters(cleared);
        onFiltersChange(cleared);
        // Déclencher un refetch côté parent après mise à jour du state (évite que la liste ne se rafraîchisse pas)
        onReset?.();
    };

    return (
        <div className="card bg-base-100 shadow-xl h-fit">
            <div className="card-body p-4">
                <h3 className="card-title text-sm mb-2">Filtres</h3>

                {/* Tri par date */}
                <div className="divider text-xs">Trier par date</div>
                <div className="form-control gap-2">
                    <label className="label cursor-pointer justify-start gap-2 py-1.5 min-h-0">
                        <span className="label-text text-xs">Plus récent</span>
                        <input
                            type="radio"
                            name="sortDate"
                            className="radio radio-xs shrink-0"
                            checked={filters.sortBy === 'date' && filters.sortOrder === 'desc'}
                            onChange={() => handleSortChange('date', 'desc')}
                        />
                    </label>
                    <label className="label cursor-pointer justify-start gap-2 py-1.5 min-h-0">
                        <span className="label-text text-xs">Plus ancien</span>
                        <input
                            type="radio"
                            name="sortDate"
                            className="radio radio-xs shrink-0"
                            checked={filters.sortBy === 'date' && filters.sortOrder === 'asc'}
                            onChange={() => handleSortChange('date', 'asc')}
                        />
                    </label>
                </div>

                {/* Tri par prix */}
                <div className="divider text-xs">Trier par prix</div>
                <div className="form-control gap-2">
                    <label className="label cursor-pointer justify-start gap-2 py-1.5 min-h-0">
                        <span className="label-text text-xs">Plus cher</span>
                        <input
                            type="radio"
                            name="sortPrice"
                            className="radio radio-xs shrink-0"
                            checked={filters.sortBy === 'price' && filters.sortOrder === 'desc'}
                            onChange={() => handleSortChange('price', 'desc')}
                        />
                    </label>
                    <label className="label cursor-pointer justify-start gap-2 py-1.5 min-h-0">
                        <span className="label-text text-xs">Moins cher</span>
                        <input
                            type="radio"
                            name="sortPrice"
                            className="radio radio-xs shrink-0"
                            checked={filters.sortBy === 'price' && filters.sortOrder === 'asc'}
                            onChange={() => handleSortChange('price', 'asc')}
                        />
                    </label>
                </div>

                {/* Catégories - Arbre react-arborist : data (pas initialData) pour que l'arbre se mette à jour quand les catégories sont chargées */}
                <div className="divider text-xs">Catégories</div>
                <div className="form-control max-h-60 overflow-x-auto overflow-y-auto rounded-lg border border-base-300 min-h-[240px] scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200">
                    <Tree
                        key={categoriesTree.length > 0 ? 'categories-loaded' : 'categories-empty'}
                        data={categoriesTree}
                        idAccessor="id"
                        childrenAccessor="children"
                        width={280}
                        height={240}
                        rowHeight={32}
                        openByDefault={true}
                        onCreate={() => null}
                        onRename={() => { }}
                        onMove={() => { }}
                        onDelete={() => { }}
                    >
                        {CategoryTreeNode}
                    </Tree>
                </div>

                {/* Condition */}
                <div className="divider text-xs">État</div>
                <div className="form-control gap-3">
                    <label className="label cursor-pointer justify-start gap-3 py-1.5 min-h-0">
                        <input
                            type="checkbox"
                            className="checkbox checkbox-xs"
                            checked={filters.condition?.includes('new') || false}
                            onChange={() => handleConditionToggle('new')}
                        />
                        <span className="label-text text-xs">Neuf</span>
                    </label>
                    <label className="label cursor-pointer justify-start gap-3 py-1.5 min-h-0">
                        <input
                            type="checkbox"
                            className="checkbox checkbox-xs"
                            checked={filters.condition?.includes('used') || false}
                            onChange={() => handleConditionToggle('used')}
                        />
                        <span className="label-text text-xs">Occasion</span>
                    </label>
                    <label className="label cursor-pointer justify-start gap-3 py-1.5 min-h-0">
                        <input
                            type="checkbox"
                            className="checkbox checkbox-xs"
                            checked={filters.condition?.includes('vintage') || false}
                            onChange={() => handleConditionToggle('vintage')}
                        />
                        <span className="label-text text-xs">Vintage</span>
                    </label>
                </div>

                {/* Prix */}
                <div className="divider text-xs">Prix</div>
                <div className="form-control">
                    <label className="label py-1">
                        <span className="label-text text-xs">Min: {formatCompactPrice(filters.minPrice ?? 0)} FCFA</span>
                        <span className="label-text text-xs">Max: {formatCompactPrice(filters.maxPrice ?? DEFAULT_MAX_PRICE)} FCFA</span>
                    </label>
                    <input
                        type="range"
                        min="0"
                        max={DEFAULT_MAX_PRICE}
                        step="10000"
                        value={filters.minPrice || 0}
                        onChange={(e) => handlePriceRangeChange(parseInt(e.target.value), filters.maxPrice ?? DEFAULT_MAX_PRICE)}
                        className="range range-xs range-primary"
                    />
                    <input
                        type="range"
                        min="0"
                        max={DEFAULT_MAX_PRICE}
                        step="10000"
                        value={filters.maxPrice ?? DEFAULT_MAX_PRICE}
                        onChange={(e) => handlePriceRangeChange(filters.minPrice ?? 0, parseInt(e.target.value))}
                        className="range range-xs range-primary"
                    />
                </div>

                {/* Bouton réinitialiser */}
                <div className="mt-4">
                    <button
                        className="btn btn-outline btn-xs btn-block"
                        onClick={clearFilters}
                    >
                        Réinitialiser
                    </button>
                </div>
            </div>
        </div>
    );
};
