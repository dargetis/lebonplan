// src/components/ui/resource-search-select.tsx
import React, { useMemo, useCallback, useState, useEffect } from 'react';
import { useList, BaseRecord } from '@refinedev/core';
import AsyncSelect from 'react-select/async';
import type { StylesConfig, Props as SelectProps } from 'react-select';
import Cookies from 'js-cookie';
import { TOKEN_KEY } from '@/config/services';

/**
 * Wrapper fonctionnel autour de react-select/async pour la sélection de ressources
 * Expose l'interface complète de react-select avec la logique de ressource intégrée
 * 
 * Utilise getOptionLabel et getOptionValue de react-select (interface standard)
 */
export interface ResourceSearchSelectProps<TData extends BaseRecord = BaseRecord>
    extends Omit<SelectProps<TData, false>, 'loadOptions' | 'options' | 'onChange' | 'value' | 'getOptionLabel' | 'getOptionValue'> {
    /** The Refine resource name (e.g., 'users', 'relay-points') - Required if useCustomEndpoint is false */
    resource?: string;

    /** Use custom endpoint instead of Refine resource */
    useCustomEndpoint?: boolean;

    /** Custom URL for custom endpoint (required if useCustomEndpoint is true) */
    customUrl?: string;

    /** Currently selected value (record ID) */
    value?: string;

    /** Callback when selection changes - receives the record ID and the full record */
    onChange?: (value: string | undefined, record?: TData) => void;

    /** Field to search in (if backend supports search) */
    searchField?: string;

    /**
     * Filters to apply to the useList query
     * Example: [{ field: 'role', operator: 'eq', value: 'transporter' }]
     */
    filters?: any[];

    /**
     * Sorters to apply to the useList query
     * Example: [{ field: 'createdAt', order: 'desc' }]
     */
    sorters?: any[];

    /** Maximum number of results to fetch (default: 20) */
    pageSize?: number;

    /** Custom data provider name if not using default */
    dataProviderName?: string;

    /**
     * Whether to filter results locally (client-side) or use backend search
     * Default: true (local filtering)
     */
    localFilter?: boolean;

    /** Minimum characters before triggering search (default: 2) */
    minSearchChars?: number;

    /** Function to get the label for an option */
    getOptionLabel?: (option: TData) => string;

    /** Function to get the value for an option */
    getOptionValue?: (option: TData) => string;

    /** Function to format the option label (can return React element) */
    formatOptionLabel?: (option: TData, { context }: { context: 'menu' | 'value' }) => React.ReactNode;
}

/**
 * Wrapper fonctionnel autour de react-select/async pour la sélection de ressources
 * Expose toutes les props de react-select avec la logique de ressource intégrée
 */
export function ResourceSearchSelect<TData extends BaseRecord = BaseRecord>({
    resource,
    useCustomEndpoint = false,
    customUrl,
    value,
    onChange,
    searchField = 'q',
    filters = [],
    sorters = [],
    pageSize = 20,
    dataProviderName,
    localFilter = true,
    minSearchChars = 2,
    getOptionLabel,
    getOptionValue,
    formatOptionLabel,
    ...reactSelectProps // Toutes les autres props de react-select (placeholder, className, disabled, etc.)
}: ResourceSearchSelectProps<TData>) {
    // Extraire les props communes de reactSelectProps
    const {
        placeholder = 'Rechercher...',
        className = '',
        disabled = false,
        ...otherReactSelectProps
    } = reactSelectProps as any;
    // getOptionLabel et getOptionValue sont requis de react-select
    const getLabel = getOptionLabel || ((record: TData) => String(record.id));
    const getValue = getOptionValue || ((record: TData) => String(record.id));

    const [selectedOption, setSelectedOption] = useState<TData | null>(null);
    const [isLoadingInitial, setIsLoadingInitial] = useState(false);

    // Charger les données initiales pour useList (si pas useCustomEndpoint)
    const { result: listResult } = useList<TData>({
        resource: resource || '',
        filters: filters,
        sorters,
        pagination: {
            currentPage: 1,
            pageSize: pageSize,
            mode: "server",
        },
        dataProviderName,
        queryOptions: {
            enabled: !useCustomEndpoint && !!resource,
        },
    });

    // Transformer les données de useList en options
    const allOptions = useMemo(() => {
        if (useCustomEndpoint || !listResult.data) return [];

        return listResult.data || [];
    }, [useCustomEndpoint, listResult.data]);

    // Fonction pour charger les options depuis l'API (pour useCustomEndpoint)
    const loadOptionsFromAPI = useCallback(async (inputValue: string): Promise<TData[]> => {
        if (!useCustomEndpoint || !customUrl || inputValue.length < minSearchChars) {
            return [];
        }

        try {
            const url = new URL(customUrl);
            url.searchParams.set(searchField, inputValue);
            url.searchParams.set('limit', String(pageSize));

            const token = Cookies.get(TOKEN_KEY);
            const response = await fetch(url.toString(), {
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                return [];
            }

            const data = await response.json();
            const records = (Array.isArray(data) ? data : (data.data || [])) as TData[];
            return records;
        } catch (error) {
            console.error('Error loading options from API:', error);
            return [];
        }
    }, [useCustomEndpoint, customUrl, minSearchChars, searchField, pageSize]);

    // Fonction pour filtrer localement les options
    const filterLocalOptions = useCallback((inputValue: string, options: TData[]): TData[] => {
        if (!inputValue || inputValue.length < minSearchChars) {
            return options;
        }

        const searchLower = inputValue.toLowerCase();
        return options.filter(record => {
            const label = getLabel(record);
            return label.toLowerCase().includes(searchLower);
        });
    }, [minSearchChars, getLabel]);

    // Fonction principale de chargement pour react-select
    const loadOptions = useCallback(
        async (inputValue: string): Promise<TData[]> => {
            if (useCustomEndpoint) {
                return loadOptionsFromAPI(inputValue);
            } else {
                return filterLocalOptions(inputValue, allOptions);
            }
        },
        [useCustomEndpoint, loadOptionsFromAPI, filterLocalOptions, allOptions]
    );

    // Charger l'option initiale si on a un value mais pas d'option trouvée
    const loadInitialOption = useCallback(async (id: string): Promise<TData | null> => {
        if (!useCustomEndpoint || !customUrl) return null;

        try {
            // Pour useCustomEndpoint, on peut essayer de charger depuis l'API
            // Mais souvent on n'a pas d'endpoint pour charger un seul item
            // On retourne null et on laisse l'utilisateur re-sélectionner
            return null;
        } catch (error) {
            console.error('Error loading initial option:', error);
            return null;
        }
    }, [useCustomEndpoint, customUrl]);

    // Trouver l'option sélectionnée
    useEffect(() => {
        if (!value) {
            setSelectedOption(null);
            return;
        }

        // Chercher dans allOptions d'abord
        const found = allOptions.find(record => getValue(record) === value);
        if (found) {
            setSelectedOption(found);
            return;
        }

        // Si pas trouvé et useCustomEndpoint, on ne peut pas charger facilement
        // On laisse selectedOption à null, l'utilisateur devra re-sélectionner
        if (useCustomEndpoint) {
            setSelectedOption(null);
            return;
        }

        // Pour les ressources normales, on peut essayer de charger depuis useList avec un filtre
        // Mais pour l'instant, on laisse null si pas trouvé
        setSelectedOption(null);
    }, [value, allOptions, getValue, useCustomEndpoint]);

    // Styles personnalisés pour react-select compatible avec DaisyUI
    const customStyles: StylesConfig<TData, false, any> = {
        control: (base: any, state: any) => ({
            ...base,
            minHeight: '3rem',
            borderColor: state.isFocused ? 'hsl(var(--p))' : 'hsl(var(--bc) / 0.2)',
            boxShadow: state.isFocused ? '0 0 0 2px hsl(var(--p) / 0.2)' : 'none',
            backgroundColor: 'hsl(var(--b1))',
            '&:hover': {
                borderColor: 'hsl(var(--p))',
            },
        }),
        menu: (base: any) => ({
            ...base,
            zIndex: 9999,
            backgroundColor: 'hsl(var(--b1))',
        }),
        menuList: (base: any) => ({
            ...base,
            backgroundColor: 'hsl(var(--b1))',
            padding: '0.5rem',
        }),
        option: (base: any, state: any) => ({
            ...base,
            backgroundColor: state.isSelected
                ? 'hsl(var(--p))'
                : state.isFocused
                    ? 'hsl(var(--b2))'
                    : 'hsl(var(--b1))',
            color: state.isSelected ? 'hsl(var(--pc))' : 'hsl(var(--bc))',
            cursor: 'pointer',
            '&:active': {
                backgroundColor: state.isSelected ? 'hsl(var(--p))' : 'hsl(var(--b3))',
            },
        }),
        placeholder: (base: any) => ({
            ...base,
            color: 'hsl(var(--bc) / 0.5)',
        }),
        singleValue: (base: any) => ({
            ...base,
            color: 'hsl(var(--bc))',
        }),
        input: (base: any) => ({
            ...base,
            color: 'hsl(var(--bc))',
        }),
        valueContainer: (base: any) => ({
            ...base,
            backgroundColor: 'hsl(var(--b1))',
        }),
        indicatorsContainer: (base: any) => ({
            ...base,
            backgroundColor: 'hsl(var(--b1))',
        }),
        indicatorSeparator: (base: any) => ({
            ...base,
            backgroundColor: 'hsl(var(--bc) / 0.2)',
        }),
    };

    return (
        <div className={className}>
            <AsyncSelect<TData, false>
                {...otherReactSelectProps}
                value={selectedOption}
                onChange={(option) => {
                    setSelectedOption(option);
                    if (option) {
                        onChange?.(getValue(option), option);
                    } else {
                        onChange?.(undefined);
                    }
                }}
                loadOptions={loadOptions}
                getOptionLabel={getLabel}
                getOptionValue={getValue}
                formatOptionLabel={formatOptionLabel}
                placeholder={placeholder}
                isDisabled={disabled}
                defaultOptions={!useCustomEndpoint ? allOptions.slice(0, 10) : false}
                cacheOptions
                noOptionsMessage={({ inputValue }) =>
                    inputValue.length < minSearchChars
                        ? `Saisissez au moins ${minSearchChars} caractères`
                        : 'Aucun résultat trouvé'
                }
                loadingMessage={() => 'Chargement...'}
                className="react-select-container"
                classNamePrefix="react-select"
                styles={customStyles}
                isClearable
                isSearchable
            />
        </div>
    );
}
