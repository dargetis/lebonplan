"use client";

import React, { useState, useEffect } from 'react';
import { useCustom } from '@refinedev/core';
import { ANNOUNCEMENTS_SERVICE_URL } from '@/config/services';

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
}) => {
    const [filters, setFilters] = useState<AnnouncementFilters>({
        categoryIds: [],
        condition: [],
        minPrice: 0,
        maxPrice: 1000000,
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
    // Le data provider enveloppe dans { data: ... }, donc categoriesResult.data contient le tableau
    const categoriesTree = Array.isArray(categoriesResult?.data)
        ? categoriesResult.data
        : Array.isArray(categoriesResult)
            ? categoriesResult
            : [];

    // Composant récursif pour afficher l'arbre de catégories avec collapse
    const CategoryTreeItem: React.FC<{
        category: Category;
        filters: AnnouncementFilters;
        onToggle: (categoryId: string) => void;
    }> = ({ category, filters, onToggle }) => {
        const hasChildren = category.children && category.children.length > 0;
        const isChecked = filters.categoryIds?.includes(category.id) || false;

        if (hasChildren) {
            return (
                <div className="collapse collapse-arrow bg-base-200">
                    <input type="checkbox" />
                    <div className="collapse-title p-2 min-h-0">
                        <label className="flex gap-2 cursor-pointer label-text text-xs items-center">
                            <input
                                type="checkbox"
                                className="checkbox checkbox-xs"
                                checked={isChecked}
                                onChange={() => onToggle(category.id)}
                                onClick={(e) => e.stopPropagation()}
                            />
                            <span className="text-xs">{category.name}</span>
                        </label>
                    </div>
                    <div className="collapse-content pl-4">
                        {category.children?.map((child) => (
                            <CategoryTreeItem
                                key={child.id}
                                category={child}
                                filters={filters}
                                onToggle={onToggle}
                            />
                        ))}
                    </div>
                </div>
            );
        }

        return (
            <label className="flex gap-2 cursor-pointer label-text text-xs">
                <input
                    type="checkbox"
                    className="checkbox checkbox-xs"
                    checked={isChecked}
                    onChange={() => onToggle(category.id)}
                />
                <span className="text-xs">{category.name}</span>
            </label>
        );
    };

    // Fonction pour mettre à jour les filtres et notifier le parent
    const updateFilters = (updates: Partial<AnnouncementFilters>) => {
        const newFilters = { ...filters, ...updates };
        setFilters(newFilters);
        // Envoyer seulement les valeurs changées au parent
        onFiltersChange(updates);
    };

    const handleCategoryToggle = (categoryId: string) => {
        const currentIds = filters.categoryIds || [];
        const newIds = currentIds.includes(categoryId)
            ? currentIds.filter(id => id !== categoryId)
            : [...currentIds, categoryId];
        updateFilters({ categoryIds: newIds });
    };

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
            maxPrice: 1000000,
            sortBy: 'date' as const,
            sortOrder: 'desc' as const,
        };
        setFilters(cleared);
        onFiltersChange(cleared);
    };

    return (
        <div className="card bg-base-100 shadow-xl h-fit">
            <div className="card-body p-4">
                <h3 className="card-title text-sm mb-4">Filtres</h3>

                {/* Tri par date */}
                <div className="divider text-xs">Trier par date</div>
                <div className="form-control gap-2">
                    <label className="flex gap-2 cursor-pointer label-text text-xs">
                        <input
                            type="radio"
                            name="sortDate"
                            className="radio radio-xs"
                            checked={filters.sortBy === 'date' && filters.sortOrder === 'desc'}
                            onChange={() => handleSortChange('date', 'desc')}
                        />
                        <span className="text-xs">Plus récent</span>
                    </label>
                    <label className="flex gap-2 cursor-pointer label-text text-xs">
                        <input
                            type="radio"
                            name="sortDate"
                            className="radio radio-xs"
                            checked={filters.sortBy === 'date' && filters.sortOrder === 'asc'}
                            onChange={() => handleSortChange('date', 'asc')}
                        />
                        <span className="text-xs">Plus ancien</span>
                    </label>
                </div>

                {/* Tri par prix */}
                <div className="divider text-xs">Trier par prix</div>
                <div className="form-control gap-2">
                    <label className="flex gap-2 cursor-pointer label-text text-xs">
                        <input
                            type="radio"
                            name="sortPrice"
                            className="radio radio-xs"
                            checked={filters.sortBy === 'price' && filters.sortOrder === 'desc'}
                            onChange={() => handleSortChange('price', 'desc')}
                        />
                        <span className="text-xs">Plus cher</span>
                    </label>
                    <label className="flex gap-2 cursor-pointer label-text text-xs">
                        <input
                            type="radio"
                            name="sortPrice"
                            className="radio radio-xs"
                            checked={filters.sortBy === 'price' && filters.sortOrder === 'asc'}
                            onChange={() => handleSortChange('price', 'asc')}
                        />
                        <span className="text-xs">Moins cher</span>
                    </label>
                </div>

                {/* Catégories - Arbre collapsible avec DaisyUI collapse */}
                <div className="divider text-xs">Catégories</div>
                <div className="form-control gap-2 max-h-48 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200">
                    {categoriesTree.map((category) => (
                        <CategoryTreeItem
                            key={category.id}
                            category={category}
                            filters={filters}
                            onToggle={handleCategoryToggle}
                        />
                    ))}
                </div>

                {/* Condition */}
                <div className="divider text-xs">État</div>
                <div className="form-control gap-2">
                    <label className="flex gap-2 cursor-pointer label-text text-xs">
                        <input
                            type="checkbox"
                            className="checkbox checkbox-xs"
                            checked={filters.condition?.includes('new') || false}
                            onChange={() => handleConditionToggle('new')}
                        />
                        <span className="text-xs">Neuf</span>
                    </label>
                    <label className="flex gap-2 cursor-pointer label-text text-xs">
                        <input
                            type="checkbox"
                            className="checkbox checkbox-xs"
                            checked={filters.condition?.includes('used') || false}
                            onChange={() => handleConditionToggle('used')}
                        />
                        <span className="text-xs">Occasion</span>
                    </label>
                    <label className="flex gap-2 cursor-pointer label-text text-xs">
                        <input
                            type="checkbox"
                            className="checkbox checkbox-xs"
                            checked={filters.condition?.includes('vintage') || false}
                            onChange={() => handleConditionToggle('vintage')}
                        />
                        <span className="text-xs">Vintage</span>
                    </label>
                </div>

                {/* Prix */}
                <div className="divider text-xs">Prix</div>
                <div className="form-control">
                    <label className="label py-1">
                        <span className="label-text text-xs">Min: {formatCompactPrice(filters.minPrice ?? 0)} FCFA</span>
                        <span className="label-text text-xs">Max: {formatCompactPrice(filters.maxPrice ?? 1000000)} FCFA</span>
                    </label>
                    <input
                        type="range"
                        min="0"
                        max="1000000"
                        step="10000"
                        value={filters.minPrice || 0}
                        onChange={(e) => handlePriceRangeChange(parseInt(e.target.value), filters.maxPrice || 1000000)}
                        className="range range-xs range-primary"
                    />
                    <input
                        type="range"
                        min="0"
                        max="1000000"
                        step="10000"
                        value={filters.maxPrice || 1000000}
                        onChange={(e) => handlePriceRangeChange(filters.minPrice || 0, parseInt(e.target.value))}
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
