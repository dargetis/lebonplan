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
        if (!useCustomEndpoint || !customUrl || !id) return null;

        try {
            // Essayer de charger l'option via l'endpoint de recherche avec l'ID
            // On fait une recherche avec l'ID comme terme de recherche
            const url = new URL(customUrl);
            url.searchParams.set(searchField, id);
            url.searchParams.set('limit', '1');

            const token = Cookies.get(TOKEN_KEY);
            const response = await fetch(url.toString(), {
                headers: {
                    'Authorization': token ? `Bearer ${token}` : '',
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                return null;
            }

            const data = await response.json();
            const records = (Array.isArray(data) ? data : (data.data || [])) as TData[];

            // Chercher l'enregistrement avec l'ID exact
            const found = records.find(record => getValue(record) === id);
            return found || null;
        } catch (error) {
            console.error('Error loading initial option:', error);
            return null;
        }
    }, [useCustomEndpoint, customUrl, searchField, getValue]);

    // Trouver l'option sélectionnée
    useEffect(() => {
        if (!value) {
            // Ne réinitialiser que si nécessaire
            if (selectedOption !== null) {
                setSelectedOption(null);
            }
            return;
        }

        // Si selectedOption est déjà défini avec le bon ID, ne rien faire
        if (selectedOption && getValue(selectedOption) === value) {
            return;
        }

        // Chercher dans allOptions d'abord
        const found = allOptions.find(record => getValue(record) === value);
        if (found) {
            setSelectedOption(found);
            return;
        }

        // Si pas trouvé et useCustomEndpoint, essayer de charger l'option initiale
        if (useCustomEndpoint) {
            setIsLoadingInitial(true);
            loadInitialOption(value)
                .then((option) => {
                    if (option) {
                        setSelectedOption(option);
                    }
                })
                .catch((error) => {
                    console.error('Error loading initial option:', error);
                })
                .finally(() => {
                    setIsLoadingInitial(false);
                });
            return;
        }

        // Pour les ressources normales, ne pas réinitialiser si on a déjà une valeur sélectionnée
        // L'utilisateur vient peut-être de faire une sélection
        if (!selectedOption) {
            // Pas d'option trouvée et pas de custom endpoint
            // On ne fait rien, l'utilisateur devra rechercher et sélectionner
        }
    }, [value, allOptions, getValue, useCustomEndpoint, loadInitialOption]);

    // Styles personnalisés pour react-select compatible avec DaisyUI
    // Utilisation de couleurs RGB/hex solides pour éviter les problèmes de transparence
    const customStyles: StylesConfig<TData, false, any> = {
        control: (base: any, state: any) => ({
            ...base,
            minHeight: '3rem',
            borderColor: state.isFocused ? '#570df8' : 'rgba(0, 0, 0, 0.2)',
            boxShadow: state.isFocused ? '0 0 0 2px rgba(87, 13, 248, 0.2)' : 'none',
            backgroundColor: '#ffffff',
            '&:hover': {
                borderColor: '#570df8',
            },
        }),
        menu: (base: any) => ({
            ...base,
            zIndex: 9999,
            backgroundColor: '#ffffff',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.3)',
            border: '1px solid rgba(0, 0, 0, 0.15)',
            borderRadius: '0.5rem',
        }),
        menuList: (base: any) => ({
            ...base,
            backgroundColor: '#ffffff',
            padding: '0.5rem',
            borderRadius: '0.5rem',
        }),
        option: (base: any, state: any) => ({
            ...base,
            backgroundColor: state.isSelected
                ? '#570df8'
                : state.isFocused
                    ? '#f3f4f6'
                    : '#ffffff',
            color: state.isSelected ? '#ffffff' : '#1f2937',
            cursor: 'pointer',
            padding: '0.75rem 1rem',
            borderRadius: '0.375rem',
            margin: '0.125rem 0',
            transition: 'all 0.15s ease',
            fontWeight: state.isSelected ? '600' : '400',
            '&:active': {
                backgroundColor: state.isSelected ? '#4506cb' : '#e5e7eb',
            },
        }),
        placeholder: (base: any) => ({
            ...base,
            color: 'rgba(0, 0, 0, 0.4)',
        }),
        singleValue: (base: any) => ({
            ...base,
            color: '#1f2937',
            fontWeight: '500',
        }),
        input: (base: any) => ({
            ...base,
            color: '#1f2937',
        }),
        valueContainer: (base: any) => ({
            ...base,
            backgroundColor: '#ffffff',
            padding: '0.25rem 0.75rem',
        }),
        indicatorsContainer: (base: any) => ({
            ...base,
            backgroundColor: '#ffffff',
        }),
        indicatorSeparator: (base: any) => ({
            ...base,
            backgroundColor: 'rgba(0, 0, 0, 0.2)',
        }),
        loadingIndicator: (base: any) => ({
            ...base,
            color: '#570df8',
        }),
        noOptionsMessage: (base: any) => ({
            ...base,
            color: 'rgba(0, 0, 0, 0.5)',
            padding: '1rem',
            backgroundColor: '#ffffff',
        }),
        loadingMessage: (base: any) => ({
            ...base,
            color: 'rgba(0, 0, 0, 0.5)',
            padding: '1rem',
            backgroundColor: '#ffffff',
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
                isDisabled={disabled || isLoadingInitial}
                defaultOptions={!useCustomEndpoint ? allOptions.slice(0, 10) : selectedOption ? [selectedOption] : false}
                cacheOptions
                noOptionsMessage={({ inputValue }) =>
                    inputValue.length < minSearchChars
                        ? `Saisissez au moins ${minSearchChars} caractères`
                        : 'Aucun résultat trouvé'
                }
                loadingMessage={() => isLoadingInitial ? 'Chargement de la sélection...' : 'Chargement...'}
                isLoading={isLoadingInitial}
                className="react-select-container"
                classNamePrefix="react-select"
                styles={customStyles}
                isClearable
                isSearchable
            />
        </div>
    );
}
