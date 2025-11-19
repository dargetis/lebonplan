"use client";

import React, { useEffect, useCallback } from 'react';

interface EntitySelectorProps<T> {
    entities: T[];
    selectedId: string | null;
    onSelect: (id: string) => void;
    getId: (entity: T) => string;
    getTitle: (entity: T) => string;
    getSubtitle?: (entity: T) => string;
    getIcon?: (entity: T) => React.ReactNode;
    getBadge?: (entity: T) => React.ReactNode;
    localStorageKey: string;
    emptyMessage?: string;
}

export function EntitySelector<T>({
    entities,
    selectedId,
    onSelect,
    getId,
    getTitle,
    getSubtitle,
    getIcon,
    getBadge,
    localStorageKey,
    emptyMessage = "Aucun élément disponible"
}: EntitySelectorProps<T>) {

    // Auto-select from localStorage or first entity
    useEffect(() => {
        console.log('EntitySelector useEffect:', {
            entitiesLength: entities.length,
            selectedId,
            localStorageKey
        });

        if (entities.length === 0) return;

        // Try to get from localStorage first
        const savedId = localStorage.getItem(localStorageKey);
        console.log('Saved ID from localStorage:', savedId);

        if (savedId && entities.some(e => getId(e) === savedId)) {
            // Use saved value if it still exists
            console.log('Selecting saved entity:', savedId);
            onSelect(savedId);
        } else if (!selectedId) {
            // Otherwise select first entity
            const firstId = getId(entities[0]);
            console.log('Selecting first entity:', firstId);
            onSelect(firstId);
        }
    }, [entities.length, selectedId, localStorageKey]);

    // Save to localStorage when selection changes
    useEffect(() => {
        if (selectedId) {
            localStorage.setItem(localStorageKey, selectedId);
        }
    }, [selectedId, localStorageKey]);

    if (entities.length === 0) {
        return (
            <div className="alert alert-info">
                <span>{emptyMessage}</span>
            </div>
        );
    }

    return (
        <div className="space-y-3 max-w-2xl">
            {entities.map((entity) => {
                const id = getId(entity);
                const isSelected = selectedId === id;

                return (
                    <label
                        key={id}
                        className={`card cursor-pointer transition-all ${
                            isSelected
                                ? 'bg-primary text-primary-content shadow-lg border-2 border-primary'
                                : 'bg-base-200 hover:bg-base-300 border-2 border-base-300'
                        }`}
                    >
                        <div className="card-body p-4">
                            <div className="flex items-center gap-4">
                                {entities.length > 1 && (
                                    <input
                                        type="radio"
                                        name="entity-selector"
                                        className="radio radio-primary"
                                        checked={isSelected}
                                        onChange={() => onSelect(id)}
                                    />
                                )}

                                {getIcon && (
                                    <div className={isSelected ? 'text-primary-content' : 'text-primary'}>
                                        {getIcon(entity)}
                                    </div>
                                )}

                                <div className="flex-1">
                                    <h3 className="font-semibold">{getTitle(entity)}</h3>
                                    {getSubtitle && (
                                        <p className={`text-sm ${isSelected ? 'opacity-90' : 'text-gray-600'}`}>
                                            {getSubtitle(entity)}
                                        </p>
                                    )}
                                </div>

                                {getBadge && (
                                    <div>
                                        {getBadge(entity)}
                                    </div>
                                )}
                            </div>
                        </div>
                    </label>
                );
            })}
        </div>
    );
}
