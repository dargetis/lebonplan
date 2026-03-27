// src/components/ui/resource-search-select.tsx
import React, { useMemo, useCallback, useState, useEffect, useId } from 'react';
import { useList, useOne, useCustom, useDataProvider, BaseRecord, type HttpError } from '@refinedev/core';
import AsyncSelect from 'react-select/async';
import type { StylesConfig, Props as SelectProps } from 'react-select';
import type { ResourceSelectCustomFetchers } from '@/utils/resource-select-fetchers';

/**
 * Select asynchrone pour la sélection de ressources (Refine ou custom).
 * Modèle interne toujours multi-select ; en single, value = selectedItems[0].
 *
 * - Mode Refine : resource → useList (recherche), useOne (résolution par ID).
 * - Mode custom (recommandé) : customFetchers → dataProvider.custom (recherche), useCustom (getOne), capturé par Refine.
 * - Mode custom legacy : useCustomResourceSearch / useCustomResourceGetOne (fonctions manuelles).
 */
export interface ResourceSearchSelectProps<TData extends BaseRecord = BaseRecord>
    extends Readonly<Omit<SelectProps<TData, false>, 'loadOptions' | 'options' | 'onChange' | 'value' | 'getOptionLabel' | 'getOptionValue'>> {
    /** Ressource Refine (ex. 'users', 'relay-points'). Utilisé si pas de customFetchers ni useCustomResourceSearch. */
    resource?: string;

    /** Config Refine useCustom / dataProvider.custom (recherche + getOne). Prioritaire. */
    customFetchers?: ResourceSelectCustomFetchers;

    /** Recherche custom legacy : (inputValue) => Promise<TData[]> */
    useCustomResourceSearch?: (inputValue: string) => Promise<TData[]>;

    /** Résolution par ID custom legacy : (id) => Promise<TData | null> */
    useCustomResourceGetOne?: (id: string) => Promise<TData | null>;

    value?: string;
    onChange?: (value: string | undefined, record?: TData) => void;

    filters?: any[];
    sorters?: any[];
    pageSize?: number;
    dataProviderName?: string;
    localFilter?: boolean;
    minSearchChars?: number;

    getOptionLabel?: (option: TData) => string;
    getOptionValue?: (option: TData) => string;
    formatOptionLabel?: (option: TData, { context }: { context: 'menu' | 'value' }) => React.ReactNode;
}

function mergeDistinctById<T extends BaseRecord>(getValue: (r: T) => string, ...lists: T[][]): T[] {
    const seen = new Set<string>();
    const result: T[] = [];
    for (const list of lists) {
        for (const item of list) {
            const id = getValue(item);
            if (!seen.has(id)) {
                seen.add(id);
                result.push(item);
            }
        }
    }
    return result;
}

function normalizeCustomData<T>(raw: unknown): T[] {
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === 'object' && 'data' in (raw as object)) return ((raw as { data?: T[] }).data ?? []) as T[];
    return [];
}

export function ResourceSearchSelect<TData extends BaseRecord = BaseRecord>({
    resource,
    customFetchers,
    useCustomResourceSearch,
    useCustomResourceGetOne,
    value,
    onChange,
    filters = [],
    sorters = [],
    pageSize = 20,
    dataProviderName,
    localFilter = true,
    minSearchChars = 2,
    getOptionLabel,
    getOptionValue,
    formatOptionLabel,
    ...reactSelectProps
}: ResourceSearchSelectProps<TData>) {
    const {
        placeholder = 'Rechercher...',
        className = '',
        disabled = false,
        ...otherReactSelectProps
    } = reactSelectProps as any;
    const generatedId = useId();
    const stableInstanceId = (otherReactSelectProps.instanceId as string | undefined)
        ?? `resource-search-${generatedId.replace(/:/g, '')}`;

    const getLabel = getOptionLabel ?? ((r: TData) => String(r.id));
    const getVal = getOptionValue ?? ((r: TData) => String(r.id));

    const isCustomMode = !!customFetchers || !!useCustomResourceSearch;
    const useRefineCustom = !!customFetchers;

    // Toujours multi en interne ; single = selectedItems[0]
    const [selectedItems, setSelectedItems] = useState<TData[]>([]);
    const [loadingOne, setLoadingOne] = useState(false);
    const [isDarkTheme, setIsDarkTheme] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const computeIsDark = () => {
            const htmlTheme = document.documentElement.getAttribute('data-theme')?.toLowerCase() ?? '';
            const bodyTheme = document.body.getAttribute('data-theme')?.toLowerCase() ?? '';
            const themeValue = `${htmlTheme} ${bodyTheme}`;
            if (themeValue.includes('dark')) return true;
            if (themeValue.includes('light')) return false;
            return false;
        };

        const updateTheme = () => setIsDarkTheme(computeIsDark());

        updateTheme();
        const observer = new MutationObserver(updateTheme);
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme', 'class'],
        });
        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-theme', 'class'],
        });

        return () => {
            observer.disconnect();
        };
    }, []);

    const getDataProvider = useDataProvider();
    const dataProvider = getDataProvider(dataProviderName);
    const oneId = value || undefined;
    const getOneConfig = customFetchers && oneId ? customFetchers.getGetOneConfig(oneId) : null;
    const customOne = useCustom<TData, HttpError, unknown, unknown, TData>({
        url: getOneConfig?.url ?? '',
        method: 'get',
        queryOptions: {
            enabled: useRefineCustom && !!oneId && !!getOneConfig?.url,
        },
        dataProviderName,
    });
    const customOneData = customOne.result.data as TData | undefined;
    const customOneLoading = customOne.query.isPending;

    const { result: listResult } = useList<TData>({
        resource: resource ?? '',
        filters,
        sorters,
        pagination: { currentPage: 1, pageSize, mode: 'server' },
        dataProviderName,
        queryOptions: { enabled: !isCustomMode && !!resource },
    });

    const oneQuery = useOne<TData>({
        resource: resource ?? '',
        id: oneId ?? '',
        dataProviderName,
        queryOptions: {
            enabled: !isCustomMode && !!resource && !!oneId,
        },
    });
    const oneData = useRefineCustom ? customOneData : oneQuery.result;
    const oneLoading = useRefineCustom ? customOneLoading : oneQuery.query.isPending;

    const allOptions = useMemo(() => {
        if (isCustomMode || !listResult.data) return [];
        return listResult.data;
    }, [isCustomMode, listResult.data]);

    const filterLocal = useCallback(
        (inputValue: string, options: TData[]): TData[] => {
            if (!inputValue || inputValue.length < minSearchChars) return options;
            const q = inputValue.toLowerCase();
            return options.filter((r) => getLabel(r).toLowerCase().includes(q));
        },
        [minSearchChars, getLabel]
    );

    const loadOptions = useCallback(
        async (inputValue: string): Promise<TData[]> => {
            let list: TData[];
            if (useRefineCustom && customFetchers) {
                const config = customFetchers.getSearchConfig(inputValue);
                if (!config.url || !dataProvider?.custom) {
                    return mergeDistinctById(getVal, selectedItems, []);
                }
                try {
                    const res = await dataProvider.custom({ url: config.url, method: config.method, ...config.config });
                    list = normalizeCustomData<TData>(res.data);
                    // Pas de filtre local : le backend pilote la recherche (q, limit).
                    list = list.slice(0, 20);
                } catch {
                    list = [];
                }
            } else if (isCustomMode && useCustomResourceSearch) {
                list = await useCustomResourceSearch(inputValue);
            } else {
                list = filterLocal(inputValue, allOptions);
            }
            return mergeDistinctById(getVal, selectedItems, list);
        },
        [useRefineCustom, customFetchers, dataProvider, useCustomResourceSearch, isCustomMode, filterLocal, allOptions, selectedItems, getVal, minSearchChars]
    );

    // Sync value → selectedItems (Refine: useOne; custom: useCustom ou useCustomResourceGetOne legacy)
    useEffect(() => {
        if (!value) {
            setSelectedItems([]);
            return;
        }
        if (selectedItems.length === 1 && getVal(selectedItems[0]) === value) return;

        if (useRefineCustom && !customOneLoading) {
            setSelectedItems(customOneData ? [customOneData] : []);
            return;
        }
        if (isCustomMode && useCustomResourceGetOne) {
            setLoadingOne(true);
            useCustomResourceGetOne(value)
                .then((item) => setSelectedItems(item ? [item] : []))
                .catch(() => setSelectedItems([]))
                .finally(() => setLoadingOne(false));
            return;
        }

        if (!isCustomMode) {
            const fromList = allOptions.find((r) => getVal(r) === value);
            if (fromList) {
                setSelectedItems([fromList]);
                return;
            }
            if (oneData) {
                setSelectedItems([oneData]);
            }
        }
    }, [value, useRefineCustom, customOneData, customOneLoading, isCustomMode, useCustomResourceGetOne, oneData, allOptions, getVal]);

    const currentOption = selectedItems[0] ?? null;
    const isDisabled = disabled;
    const defaultOptionsValue = isCustomMode
        ? (currentOption ? [currentOption] : false)
        : mergeDistinctById(getVal, selectedItems, allOptions.slice(0, 10));

    const customStyles: StylesConfig<TData, false, any> = {
        control: (base, state) => ({
            ...base,
            minHeight: '3rem',
            borderColor: state.isFocused
                ? (isDarkTheme ? '#60a5fa' : '#570df8')
                : (isDarkTheme ? '#475569' : 'rgba(0, 0, 0, 0.2)'),
            boxShadow: state.isFocused
                ? (isDarkTheme ? '0 0 0 2px rgba(96, 165, 250, 0.25)' : '0 0 0 2px rgba(87, 13, 248, 0.2)')
                : 'none',
            backgroundColor: isDarkTheme ? '#0f172a' : '#ffffff',
            color: isDarkTheme ? '#f8fafc' : '#1f2937',
            '&:hover': { borderColor: isDarkTheme ? '#60a5fa' : '#570df8' },
        }),
        menu: (base) => ({
            ...base,
            zIndex: 9999,
            backgroundColor: isDarkTheme ? '#0f172a' : '#ffffff',
            boxShadow: isDarkTheme
                ? '0 16px 32px -8px rgba(2, 6, 23, 0.75)'
                : '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.3)',
            border: isDarkTheme
                ? '1px solid rgba(148, 163, 184, 0.22)'
                : '1px solid rgba(0, 0, 0, 0.15)',
            borderRadius: '0.5rem',
        }),
        menuList: (base) => ({
            ...base,
            backgroundColor: isDarkTheme ? '#0f172a' : '#ffffff',
            padding: '0.5rem',
            borderRadius: '0.5rem',
        }),
        option: (base, state) => {
            const bg = state.isSelected
                ? (isDarkTheme ? '#1d4ed8' : '#570df8')
                : state.isFocused
                    ? (isDarkTheme ? '#1e293b' : '#f3f4f6')
                    : (isDarkTheme ? '#0f172a' : '#ffffff');
            return {
                ...base,
                backgroundColor: bg,
                color: state.isSelected ? '#ffffff' : (isDarkTheme ? '#e2e8f0' : '#1f2937'),
                cursor: 'pointer',
                padding: '0.75rem 1rem',
                borderRadius: '0.375rem',
                margin: '0.125rem 0',
                transition: 'all 0.15s ease',
                fontWeight: state.isSelected ? '600' : '400',
                '&:active': {
                    backgroundColor: state.isSelected
                        ? (isDarkTheme ? '#1e40af' : '#4506cb')
                        : (isDarkTheme ? '#334155' : '#e5e7eb'),
                },
            };
        },
        placeholder: (base) => ({ ...base, color: isDarkTheme ? 'rgba(226, 232, 240, 0.55)' : 'rgba(0, 0, 0, 0.4)' }),
        singleValue: (base) => ({ ...base, color: isDarkTheme ? '#f8fafc' : '#1f2937', fontWeight: '500' }),
        input: (base) => ({ ...base, color: isDarkTheme ? '#f8fafc' : '#1f2937' }),
        valueContainer: (base) => ({
            ...base,
            backgroundColor: isDarkTheme ? '#0f172a' : '#ffffff',
            padding: '0.25rem 0.75rem',
        }),
        indicatorsContainer: (base) => ({ ...base, backgroundColor: isDarkTheme ? '#0f172a' : '#ffffff' }),
        dropdownIndicator: (base, state) => ({
            ...base,
            color: state.isFocused
                ? (isDarkTheme ? '#93c5fd' : '#570df8')
                : (isDarkTheme ? '#cbd5e1' : '#4b5563'),
            '&:hover': {
                color: isDarkTheme ? '#bfdbfe' : '#570df8',
            },
        }),
        clearIndicator: (base) => ({
            ...base,
            color: isDarkTheme ? '#cbd5e1' : '#4b5563',
            '&:hover': {
                color: isDarkTheme ? '#f8fafc' : '#111827',
            },
        }),
        indicatorSeparator: (base) => ({ ...base, backgroundColor: isDarkTheme ? 'rgba(148, 163, 184, 0.28)' : 'rgba(0, 0, 0, 0.2)' }),
        loadingIndicator: (base) => ({ ...base, color: isDarkTheme ? '#93c5fd' : '#570df8' }),
        noOptionsMessage: (base) => ({
            ...base,
            color: isDarkTheme ? 'rgba(226, 232, 240, 0.68)' : 'rgba(0, 0, 0, 0.5)',
            padding: '1rem',
            backgroundColor: isDarkTheme ? '#0f172a' : '#ffffff',
        }),
        loadingMessage: (base) => ({
            ...base,
            color: isDarkTheme ? 'rgba(226, 232, 240, 0.68)' : 'rgba(0, 0, 0, 0.5)',
            padding: '1rem',
            backgroundColor: isDarkTheme ? '#0f172a' : '#ffffff',
        }),
    };

    return (
        <div className={className}>
            <AsyncSelect<TData, false>
                {...otherReactSelectProps}
                instanceId={stableInstanceId}
                value={currentOption}
                onChange={(option) => {
                    setSelectedItems(option ? [option] : []);
                    onChange?.(option ? getVal(option) : undefined, option ?? undefined);
                }}
                loadOptions={loadOptions}
                getOptionLabel={getLabel}
                getOptionValue={getVal}
                formatOptionLabel={formatOptionLabel}
                placeholder={placeholder}
                isDisabled={isDisabled}
                defaultOptions={defaultOptionsValue}
                cacheOptions
                noOptionsMessage={({ inputValue }) =>
                    inputValue.length < minSearchChars
                        ? `Saisissez au moins ${minSearchChars} caractères`
                        : 'Aucun résultat trouvé'
                }
                loadingMessage={() => (loadingOne || oneLoading ? 'Chargement de la sélection...' : 'Chargement...')}
                isLoading={loadingOne || oneLoading}
                className="react-select-container"
                classNamePrefix="react-select"
                styles={customStyles}
                isClearable
                isSearchable
            />
        </div>
    );
}
