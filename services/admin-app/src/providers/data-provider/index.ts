// src/providers/data-provider/index.ts
import {
    DataProvider,
    GetListParams,
    GetListResponse,
    BaseRecord,
    CrudFilter,
    CrudOperators,
    CrudSorting,
    GetOneParams,
    CreateParams,
    UpdateParams,
    DeleteOneParams,
    DeleteOneResponse,
    CustomParams
} from "@refinedev/core";
import {
    mockData,
    User,
    Announcement,
    Transaction,
    Delivery,
    Ad,
    Payment,
    Transporter,
    Depot
} from "./mock-data";

// Type pour les champs disponibles sur nos ressources
type ResourceField = string;

// Crée un type pour les filtres avec les champs typés
interface TypedCrudFilter extends Omit<CrudFilter, 'field'> {
    field: ResourceField;
    operator: CrudOperators;
    value: any;
}

// Define a type for all of our resource records
type ResourceTypes =
    | User
    | Announcement
    | Transaction
    | Delivery
    | Ad
    | Payment
    | Transporter
    | Depot;

// Type pour les noms de ressources supportées
type ResourceNames =
    | "users"
    | "users-search"
    | "announcements"
    | "transactions"
    | "deliveries"
    | "ads"
    | "payments"
    | "transporters"
    | "depots";

/**
 * Data provider pour le mode développement avec données mockées
 */
const mockDataProvider = (): DataProvider => ({
    getList: async <TData extends BaseRecord = BaseRecord>({
        resource,
        pagination,
        filters,
        sorters
    }: GetListParams): Promise<GetListResponse<TData>> => {
        // Sélectionner les données selon la ressource
        let data: ResourceTypes[] = [];

        switch (resource as ResourceNames) {
            case "users":
            case "users-search":
                data = [...mockData.users];
                break;
            case "announcements":
                data = [...mockData.announcements];
                break;
            case "transactions":
                data = [...mockData.transactions];
                break;
            case "deliveries":
                data = [...mockData.deliveries];
                break;
            case "ads":
                data = [...mockData.ads];
                break;
            case "payments":
                data = [...mockData.payments];
                break;
            case "transporters":
                data = [...mockData.transporters];
                break;
            case "depots":
                data = [...mockData.depots];
                break;
            default:
                throw new Error(`Resource ${resource} not supported`);
        }

        // Appliquer les filtres
        if (filters && filters.length > 0) {
            data = data.filter(item => {
                return filters.every(filter => {
                    // Traitement pour les filtres de type LogicalFilter
                    if ('operator' in filter && (filter.operator === 'and' || filter.operator === 'or')) {
                        // Gestion des filtres logiques (and/or)
                        return true; // À implémenter si nécessaire
                    }

                    // Traitement pour les filtres de type ConditionFilter
                    if ('field' in filter) {
                        const fieldName = filter.field as keyof typeof item;
                        const value = item[fieldName];
                        const filterValue = filter.value;

                        // Différents types de filtrage selon l'opérateur
                        switch (filter.operator) {
                            case "eq":
                                // Pour les tableaux (comme roles), on vérifie si la valeur est incluse
                                if (Array.isArray(value)) {
                                    return value.includes(filterValue);
                                }
                                return value === filterValue;
                            case "ne":
                                return value !== filterValue;
                            case "lt":
                                return value < filterValue;
                            case "gt":
                                return value > filterValue;
                            case "lte":
                                return value <= filterValue;
                            case "gte":
                                return value >= filterValue;
                            case "contains":
                                return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
                            case "startswith":
                                return String(value).toLowerCase().startsWith(String(filterValue).toLowerCase());
                            case "endswith":
                                return String(value).toLowerCase().endsWith(String(filterValue).toLowerCase());
                            // Gestion de tous les autres opérateurs supportés par Refine
                            case "in":
                                return Array.isArray(filterValue) && filterValue.includes(value);
                            case "nin":
                                return Array.isArray(filterValue) && !filterValue.includes(value);
                            case "null":
                                return value === null || value === undefined;
                            case "nnull":
                                return value !== null && value !== undefined;
                            case "between":
                                console.log("between", value, Array.isArray(filterValue), filterValue);

                                return Array.isArray(filterValue) &&
                                    filterValue.length === 2 &&
                                    value >= filterValue[0] &&
                                    value <= filterValue[1];
                            case "nbetween":
                                return Array.isArray(filterValue) &&
                                    filterValue.length === 2 &&
                                    (value < filterValue[0] || value > filterValue[1]);
                            default:
                                return true;
                        }
                    }

                    return true;
                });
            });
        }

        // Appliquer les tris
        if (sorters && sorters.length > 0) {
            data = [...data].sort((a, b) => {
                for (const sorter of sorters) {
                    const valueA = a[sorter.field as keyof typeof a];
                    const valueB = b[sorter.field as keyof typeof b];

                    if (valueA < valueB) {
                        return sorter.order === "asc" ? -1 : 1;
                    }

                    if (valueA > valueB) {
                        return sorter.order === "asc" ? 1 : -1;
                    }
                }

                return 0;
            });
        }

        // Pagination avec vérification des valeurs nulles/undefined
        const total = data.length;

        if (pagination) {
            const current = pagination.currentPage || 1;
            const pageSize = pagination.pageSize || 10;
            const start = (current - 1) * pageSize;
            const end = start + pageSize;
            data = data.slice(start, end);
        }

        // Type cast the result to TData[] - this is necessary because TypeScript can't
        // automatically infer the correct type for different resources
        return {
            data: data as unknown as TData[],
            total,
        };
    },

    getOne: async <TData extends BaseRecord = BaseRecord>({
        resource,
        id
    }: GetOneParams): Promise<{ data: TData }> => {
        let data: ResourceTypes | undefined;

        switch (resource as ResourceNames) {
            case "users":
                data = mockData.users.find(item => item.id === Number(id));
                break;
            case "announcements":
                data = mockData.announcements.find(item => item.id === id);
                break;
            case "transactions":
                data = mockData.transactions.find(item => item.id === id);
                break;
            case "deliveries":
                data = mockData.deliveries.find(item => item.id === id);
                break;
            case "ads":
                data = mockData.ads.find(item => item.id === id);
                break;
            case "payments":
                data = mockData.payments.find(item => item.id === id);
                break;
            case "transporters":
                data = mockData.transporters.find(item => item.id === Number(id));
                break;
            case "depots":
                data = mockData.depots.find(item => item.id === Number(id));
                break;
            default:
                throw new Error(`Resource ${resource} not supported`);
        }

        if (!data) {
            throw new Error(`${resource} with id ${id} not found`);
        }

        return {
            data: data as unknown as TData,
        };
    },

    create: async <TData extends BaseRecord = BaseRecord, TVariables = {}>({
        resource,
        variables
    }: CreateParams<TVariables>): Promise<{ data: TData }> => {
        // Pour le mode mock, nous simulons simplement la création
        // Dans une application réelle, vous feriez un appel API

        const id = Math.floor(Math.random() * 10000);
        const newItem = {
            id,
            ...(variables as Record<string, unknown>),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        return {
            data: newItem as unknown as TData,
        };
    },

    update: async <TData extends BaseRecord = BaseRecord, TVariables = {}>({
        resource,
        id,
        variables
    }: UpdateParams<TVariables>): Promise<{ data: TData }> => {
        // Simuler une mise à jour
        // Dans une application réelle, vous feriez un appel API

        let foundItem: any;
        let updatedData: any;

        switch (resource as ResourceNames) {
            case "users": {
                foundItem = mockData.users.find(item => item.id === Number(id));
                break;
            }
            case "announcements": {
                foundItem = mockData.announcements.find(item => item.id === id);
                break;
            }
            case "transactions": {
                foundItem = mockData.transactions.find(item => item.id === id);
                break;
            }
            case "deliveries": {
                foundItem = mockData.deliveries.find(item => item.id === id);
                break;
            }
            case "ads": {
                foundItem = mockData.ads.find(item => item.id === id);
                break;
            }
            case "payments": {
                foundItem = mockData.payments.find(item => item.id === id);
                break;
            }
            case "transporters": {
                foundItem = mockData.transporters.find(item => item.id === Number(id));
                break;
            }
            case "depots": {
                foundItem = mockData.depots.find(item => item.id === Number(id));
                break;
            }
            default:
                throw new Error(`Resource ${resource} not supported`);
        }

        if (!foundItem) {
            throw new Error(`${resource} with id ${id} not found`);
        }

        updatedData = {
            ...foundItem,
            ...(variables as Record<string, unknown>),
            updatedAt: new Date().toISOString()
        };

        return {
            data: updatedData as unknown as TData,
        };
    },

    deleteOne: async <TData extends BaseRecord = BaseRecord, TVariables = {}>({
        resource,
        id
    }: DeleteOneParams<TVariables>): Promise<DeleteOneResponse<TData>> => {
        // Simuler une suppression
        // Dans une application réelle, vous feriez un appel API

        let data: ResourceTypes | undefined;

        switch (resource as ResourceNames) {
            case "users":
                data = mockData.users.find(item => item.id === Number(id));
                break;
            case "announcements":
                data = mockData.announcements.find(item => item.id === id);
                break;
            case "transactions":
                data = mockData.transactions.find(item => item.id === id);
                break;
            case "deliveries":
                data = mockData.deliveries.find(item => item.id === id);
                break;
            case "ads":
                data = mockData.ads.find(item => item.id === id);
                break;
            case "payments":
                data = mockData.payments.find(item => item.id === id);
                break;
            case "transporters":
                data = mockData.transporters.find(item => item.id === Number(id));
                break;
            case "depots":
                data = mockData.depots.find(item => item.id === Number(id));
                break;
            default:
                throw new Error(`Resource ${resource} not supported`);
        }

        if (!data) {
            throw new Error(`${resource} with id ${id} not found`);
        }

        return {
            data: data as unknown as TData,
        };
    },

    getApiUrl: () => {
        // Cette méthode n'est pas pertinente pour le mock provider
        return "";
    },

    custom: async <TData extends BaseRecord = BaseRecord, TVariables = {}>({
        url,
        method,
        filters,
        sorters,
        payload,
        query,
        headers
    }: CustomParams<TVariables>): Promise<{ data: TData }> => {
        console.log(`Custom request: ${method} ${url}`);

        try {
            // Gestion spéciale pour les endpoints de reset password
            const isResetPasswordEndpoint = url.includes('/auth/forget-password/reset');
            const resetToken = isResetPasswordEndpoint ? localStorage.getItem('resetToken') : null;

            const requestOptions: RequestInit = {
                method: method.toUpperCase(),
                headers: {
                    'Content-Type': 'application/json',
                    ...(resetToken && { 'Authorization': `Bearer ${resetToken}` }),
                    ...headers,
                },
            };

            // Ajouter le body pour les méthodes POST, PUT, PATCH
            if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase()) && (payload || query)) {
                requestOptions.body = JSON.stringify(payload || query);
            }

            // Ajouter les query parameters pour les méthodes GET
            if (method.toUpperCase() === 'GET' && query) {
                const searchParams = new URLSearchParams();
                Object.entries(query).forEach(([key, value]) => {
                    if (value !== undefined && value !== null) {
                        searchParams.append(key, String(value));
                    }
                });
                const queryString = searchParams.toString();
                if (queryString) {
                    url += (url.includes('?') ? '&' : '?') + queryString;
                }
            }

            const response = await fetch(url, requestOptions);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();

            // Pour les endpoints de reset password, on doit retourner la structure attendue
            if (url.includes('/auth/forget-password/code')) {
                console.log('Reset password code response:', data);
                return {
                    data: {
                        token: data.data?.token,
                        message: data.message
                    } as unknown as TData,
                };
            }

            return {
                data: data as TData,
            };
        } catch (error) {
            console.error('Custom request error:', error);
            throw error;
        }
    },
});

/**
 * Sélection du data provider selon l'environnement
 */
export const dataProvider = mockDataProvider();