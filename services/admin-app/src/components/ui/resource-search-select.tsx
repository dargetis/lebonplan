// src/components/ui/resource-search-select.tsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useList, useCustom, BaseRecord } from '@refinedev/core';
import { Search, X, ChevronDown, Loader2 } from 'lucide-react';

/**
 * Generic searchable select component that integrates with Refine's useList or useCustom hook
 *
 * @example
 * // With useCustom (custom endpoint)
 * <ResourceSearchSelect<User>
 *   useCustomEndpoint={true}
 *   customUrl="http://localhost:3001/users/search"
 *   value={userId}
 *   onChange={setUserId}
 *   formatOption={(user) => `${user.username} (${user.email})`}
 * />
 *
 * @example
 * // With useList (standard Refine resource)
 * <ResourceSearchSelect<RelayPoint>
 *   resource="relay-points"
 *   value={relayPointId}
 *   onChange={setRelayPointId}
 *   formatOption={(rp) => `${rp.name} - ${rp.city}`}
 *   localFilter={true}
 * />
 */
export interface ResourceSearchSelectProps<TData extends BaseRecord = BaseRecord> {
    /** The Refine resource name (e.g., 'users', 'relay-points') - Required if useCustomEndpoint is false */
    resource?: string;

    /** Use custom endpoint instead of Refine resource */
    useCustomEndpoint?: boolean;

    /** Custom URL for useCustom hook (required if useCustomEndpoint is true) */
    customUrl?: string;

    /** Currently selected value (record ID) */
    value?: string;

    /** Callback when selection changes */
    onChange: (value: string | undefined, record?: TData) => void;

    /** Placeholder text for the input */
    placeholder?: string;

    /** Custom class name */
    className?: string;

    /** Disabled state */
    disabled?: boolean;

    /** Minimum characters before triggering search (default: 2) */
    minSearchChars?: number;

    /** Debounce delay in ms (default: 300) */
    debounceMs?: number;

    /**
     * Function to format how an option is displayed in the dropdown
     * Example: (user) => `${user.username} (${user.email})`
     */
    formatOption: (record: TData) => string;

    /**
     * Function to format how the selected value is displayed
     * If not provided, uses formatOption
     */
    formatSelected?: (record: TData) => string;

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

    /** Field to search in (if backend supports search) */
    searchField?: string;

    /**
     * Whether to filter results locally (client-side) or use backend search
     * Default: true (local filtering)
     */
    localFilter?: boolean;

    /**
     * Function to extract the search string from a record for local filtering
     * Default: uses formatOption result
     */
    getSearchableText?: (record: TData) => string;
}

/**
 * Generic searchable select component that integrates with Refine's useList or useCustom hook
 * Can be used for any resource (users, relay-points, agencies, etc.)
 */
export function ResourceSearchSelect<TData extends BaseRecord = BaseRecord>({
    resource,
    useCustomEndpoint = false,
    customUrl,
    value,
    onChange,
    placeholder = 'Rechercher...',
    className = '',
    disabled = false,
    minSearchChars = 2,
    debounceMs = 300,
    formatOption,
    formatSelected,
    filters = [],
    sorters = [],
    pageSize = 20,
    dataProviderName,
    searchField = 'q',
    localFilter = true,
    getSearchableText,
}: ResourceSearchSelectProps<TData>) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const dropdownRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Debounce search text
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchText);
        }, debounceMs);

        return () => clearTimeout(timer);
    }, [searchText, debounceMs]);

    // Determine query params based on endpoint type
    const shouldFetch = useCustomEndpoint
        ? debouncedSearch.length >= minSearchChars
        : true;

    const queryUrl = useMemo(() => {
        if (!useCustomEndpoint || !customUrl) return '';

        const url = new URL(customUrl);
        if (debouncedSearch.length >= minSearchChars) {
            url.searchParams.set(searchField, debouncedSearch);
        }
        url.searchParams.set('limit', String(pageSize));

        return url.toString();
    }, [useCustomEndpoint, customUrl, debouncedSearch, minSearchChars, searchField, pageSize]);

    // Fetch data using useCustom if useCustomEndpoint is true
    const { result: customResult, query: customQuery } = useCustom<TData[]>({
        url: queryUrl,
        method: 'get',
        queryOptions: {
            enabled: useCustomEndpoint && shouldFetch && !!queryUrl,
        },
    });

    const customData = (customResult.data as TData[]) || [];
    const customIsLoading = customQuery.isLoading;
    const customIsFetching = customQuery.isFetching;

    // Determine filters based on local vs backend search for useList
    const queryFilters = useMemo(() => {
        if (!localFilter && debouncedSearch.length >= minSearchChars) {
            return [
                ...filters,
                {
                    field: searchField,
                    operator: 'contains',
                    value: debouncedSearch,
                },
            ];
        }
        return filters;
    }, [localFilter, debouncedSearch, minSearchChars, filters, searchField]);

    // Fetch data using Refine's useList hook if useCustomEndpoint is false
    const { result: listResult, query: listQuery } = useList<TData>({
        resource: resource || '',
        filters: queryFilters,
        sorters,
        pagination: {
            currentPage: 1,
            pageSize,
            mode: "server",
        },
        dataProviderName,
        queryOptions: {
            enabled: !useCustomEndpoint && !!resource,
        },
    });

    // Choose the appropriate result based on endpoint type
    const isLoading = useCustomEndpoint ? customIsLoading : listQuery.isLoading;
    const isFetching = useCustomEndpoint ? customIsFetching : listQuery.isFetching;

    // Extract records from the appropriate source
    const records: TData[] = useCustomEndpoint
        ? (customData || [])
        : (listResult.data || []);

    // Debug logs
    if (useCustomEndpoint && debouncedSearch.length >= minSearchChars) {
        console.log('🔍 Search Debug:', {
            queryUrl,
            isLoading,
            isFetching,
            rawData: customData,
            records: records,
            recordsLength: records.length,
        });
    }

    // Filter records locally if localFilter is true
    const filteredRecords = useMemo(() => {
        if (!localFilter || !debouncedSearch || debouncedSearch.length < minSearchChars) {
            return records;
        }

        const searchLower = debouncedSearch.toLowerCase();
        return records.filter((record) => {
            const searchableText = getSearchableText
                ? getSearchableText(record)
                : formatOption(record);
            return searchableText.toLowerCase().includes(searchLower);
        });
    }, [records, debouncedSearch, minSearchChars, localFilter, formatOption, getSearchableText]);

    // Find selected record
    const selectedRecord = useMemo(() => {
        if (!value) return null;
        return records.find((record) => String(record.id) === String(value));
    }, [value, records]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setSearchText('');
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (record: TData) => {
        onChange(String(record.id), record);
        setIsOpen(false);
        setSearchText('');
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange(undefined);
        setSearchText('');
        inputRef.current?.focus();
    };

    const handleInputClick = () => {
        if (!disabled) {
            setIsOpen(true);
            setSearchText(''); // Clear search when opening to avoid showing selected value
            inputRef.current?.focus();
        }
    };

    const displayValue = selectedRecord
        ? (formatSelected || formatOption)(selectedRecord)
        : '';

    const showNoResults = !isLoading && !isFetching && filteredRecords.length === 0 && debouncedSearch.length >= minSearchChars;
    const showMinCharsMessage = debouncedSearch.length > 0 && debouncedSearch.length < minSearchChars;

    return (
        <div className={`dropdown ${isOpen ? 'dropdown-open' : ''} ${className}`} ref={dropdownRef}>
            {/* Input with DaisyUI select styling */}
            <div
                tabIndex={0}
                className={`select select-bordered flex items-center gap-2 ${
                    disabled ? 'select-disabled' : ''
                } ${isOpen ? 'select-primary' : ''}`}
                onClick={handleInputClick}
            >
                <Search className="w-4 h-4" />

                <input
                    ref={inputRef}
                    type="text"
                    className="grow outline-none bg-transparent"
                    placeholder={!searchText && displayValue ? displayValue : placeholder}
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    disabled={disabled}
                    onFocus={() => setIsOpen(true)}
                />

                {(isLoading || isFetching) && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                )}

                {value && !disabled && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="btn btn-ghost btn-xs btn-circle"
                        tabIndex={-1}
                    >
                        <X className="w-3 h-3" />
                    </button>
                )}

                <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </div>

            {/* Dropdown content with DaisyUI dropdown-content */}
            {isOpen && (
                <div className="dropdown-content z-50 menu p-2 shadow-lg bg-base-100 rounded-box w-52 max-h-60 overflow-auto flex-nowrap">
                    {showMinCharsMessage && (
                        <li className="disabled">
                            <span className="text-sm">Saisissez au moins {minSearchChars} caractères</span>
                        </li>
                    )}

                    {showNoResults && (
                        <li className="disabled">
                            <span className="text-sm">Aucun résultat trouvé</span>
                        </li>
                    )}

                    {!showMinCharsMessage && filteredRecords.length > 0 && (
                        <>
                            {filteredRecords.map((record) => {
                                const isSelected = String(record.id) === String(value);
                                return (
                                    <li key={record.id}>
                                        <a
                                            className={isSelected ? 'active' : ''}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                handleSelect(record);
                                            }}
                                        >
                                            {formatOption(record)}
                                        </a>
                                    </li>
                                );
                            })}
                        </>
                    )}

                    {!showMinCharsMessage && !showNoResults && debouncedSearch.length < minSearchChars && records.length > 0 && (
                        <>
                            {records.slice(0, 10).map((record) => {
                                const isSelected = String(record.id) === String(value);
                                return (
                                    <li key={record.id}>
                                        <a
                                            className={isSelected ? 'active' : ''}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                handleSelect(record);
                                            }}
                                        >
                                            {formatOption(record)}
                                        </a>
                                    </li>
                                );
                            })}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
