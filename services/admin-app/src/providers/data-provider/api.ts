"use client";

import { DataProvider, GetListParams, GetListResponse, BaseRecord } from "@refinedev/core";
import axios from "axios";
import Cookies from "js-cookie";
import { dataProvider as mockDataProvider } from "./index";
import {
    USERS_SERVICE_URL,
    LOGISTICS_SERVICE_URL,
    ANNOUNCEMENTS_SERVICE_URL,
    ESCROW_SALES_SERVICE_URL,
    PAYMENTS_SERVICE_URL,
    TOKEN_KEY
} from "@/config/services";

// Configuration Axios avec authentification
const axiosInstance = axios.create();

axiosInstance.interceptors.request.use((config) => {
    // Récupérer le token depuis les cookies
    const token = Cookies.get(TOKEN_KEY);

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// Mapping des resources vers les services et leurs endpoints
interface ResourceMapping {
    serviceUrl: string;
    endpoint: string; // Endpoint spécifique (peut différer du nom de la ressource)
}

const resourceToService: Record<string, ResourceMapping> = {
    roles: { serviceUrl: USERS_SERVICE_URL, endpoint: 'roles' },
    users: { serviceUrl: USERS_SERVICE_URL, endpoint: 'users' },
    agencies: { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'agencies' },
    transporters: { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'transporters' },
    // relay-points pour les utilisateurs normaux (agency_owner, etc.)
    'relay-points': { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'relay-points' },
    // depots utilise l'endpoint "admin/relay-points" pour la gestion globale admin
    depots: { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'admin/relay-points' },
    'agency-pricings': { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'agency-pricings' },
    announcements: { serviceUrl: ANNOUNCEMENTS_SERVICE_URL, endpoint: 'announcements' },
    // Commandes utilise l'endpoint "admin/orders" dans escrow-sales-service (pour admin)
    commandes: { serviceUrl: ESCROW_SALES_SERVICE_URL, endpoint: 'admin/orders' },
    // Deliveries utilise l'endpoint "admin/deliveries" dans logistics-service (pour admin)
    deliveries: { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'admin/deliveries' },
    // Payments utilise l'endpoint "admin/payments" dans payments-service (pour admin)
    payments: { serviceUrl: PAYMENTS_SERVICE_URL, endpoint: 'admin/payments' },
};

// Helper pour vérifier si une ressource est migrée vers une vraie API
const isApiResource = (resource: string): boolean => {
    return resource in resourceToService;
};

// Helper pour construire les query params avec filtres
const buildQueryParams = (
    resource: string,
    pagination?: GetListParams['pagination'],
    filters?: any[],
    sorters?: any[]
): URLSearchParams => {
    const params = new URLSearchParams();

    // Pagination - certaines APIs utilisent 'page', d'autres 'offset'
    // Pour commandes et deliveries (nouvelles), on utilise offset
    // Pour les autres ressources existantes, on garde la compatibilité
    if (pagination) {
        if (pagination.pageSize) {
            params.append('limit', String(pagination.pageSize));
        }

        if (pagination.currentPage) {
            // Commandes, deliveries et payments utilisent offset
            if (resource === 'commandes' || resource === 'deliveries' || resource === 'payments') {
                const offset = (pagination.currentPage - 1) * (pagination.pageSize || 10);
                params.append('offset', String(offset));
            } else {
                // Les autres ressources peuvent utiliser 'page' ou ne pas avoir de pagination
                // On ne l'ajoute que si nécessaire (certaines APIs ne supportent pas la pagination)
                // Pour l'instant, on ne l'ajoute pas pour éviter de casser les APIs existantes
            }
        }
    }

    // Filtres
    if (filters && filters.length > 0) {
        filters.forEach(filter => {
            if ('field' in filter && 'operator' in filter && 'value' in filter) {
                // Pour les filtres de statut, utiliser le paramètre status
                if (filter.field === 'status' && filter.operator === 'eq') {
                    params.append('status', String(filter.value));
                }
                // Ajouter d'autres filtres selon les besoins
            }
        });
    }

    // Sorters (si supporté par l'API)
    if (sorters && sorters.length > 0) {
        const sorter = sorters[0];
        if (sorter.field) {
            params.append('order', sorter.field);
            params.append('sort', sorter.order || 'asc');
        }
    }

    return params;
};

// Data provider combiné : API pour les ressources migrées, mock pour les autres
export const dataProvider: DataProvider = {
    getList: async <TData extends BaseRecord = BaseRecord>(params: GetListParams): Promise<GetListResponse<TData>> => {
        const { resource, pagination, sorters, filters } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.getList(params);
        }

        const mapping = resourceToService[resource];
        const baseURL = mapping.serviceUrl;
        const endpoint = mapping.endpoint;
        const url = `${baseURL}/${endpoint}`;

        // Construire les query params
        const queryParams = buildQueryParams(resource, pagination, filters, sorters);
        const fullUrl = queryParams.toString() ? `${url}?${queryParams}` : url;

        try {
            const response = await axiosInstance.get(fullUrl);

            // Gestion spéciale pour les annonces (structure { results, total })
            if (resource === 'announcements') {
                if (response.data.results && typeof response.data.total === 'number') {
                    return {
                        data: response.data.results,
                        total: response.data.total,
                    };
                }
            }

            // Gestion spéciale pour commandes (orders)
            // Escrow-sales GET /orders retourne { orders: OrderSummaryResponse[], pagination: { total, limit, offset, hasMore } }
            if (resource === 'commandes') {
                if (response.data.orders && Array.isArray(response.data.orders)) {
                    // Format GetMyOrdersResponse
                    return {
                        data: response.data.orders,
                        total: response.data.pagination?.total || response.data.orders.length,
                    };
                }
                // Fallback pour d'autres formats possibles
                if (response.data.data && response.data.data.orders) {
                    return {
                        data: response.data.data.orders,
                        total: response.data.data.total || response.data.data.orders.length,
                    };
                }
                if (Array.isArray(response.data)) {
                    return {
                        data: response.data,
                        total: response.data.length,
                    };
                }
            }

            // Gestion spéciale pour deliveries
            // Logistics GET /deliveries retourne { deliveries: Delivery[], pagination: { total, limit, offset, hasMore } }
            if (resource === 'deliveries') {
                if (response.data.deliveries && Array.isArray(response.data.deliveries)) {
                    // Format avec pagination
                    return {
                        data: response.data.deliveries,
                        total: response.data.pagination?.total || response.data.deliveries.length,
                    };
                }
                // Fallback pour d'autres formats possibles
                if (response.data.data && Array.isArray(response.data.data)) {
                    return {
                        data: response.data.data,
                        total: response.data.total || response.data.data.length,
                    };
                }
                if (Array.isArray(response.data)) {
                    return {
                        data: response.data,
                        total: response.data.length,
                    };
                }
            }

            // Gestion spéciale pour depots (admin/relay-points)
            // Logistics GET /admin/relay-points retourne RelayPointResponseDto[]
            if (resource === 'depots') {
                if (Array.isArray(response.data)) {
                    return {
                        data: response.data,
                        total: response.data.length,
                    };
                }
                // Fallback si format différent
                if (response.data.data && Array.isArray(response.data.data)) {
                    return {
                        data: response.data.data,
                        total: response.data.total || response.data.data.length,
                    };
                }
            }

            // Gestion spéciale pour payments
            // Payments-service GET /payments retourne { payments: PaymentResponse[], pagination: { total, limit, offset, hasMore } }
            if (resource === 'payments') {
                if (response.data.payments && Array.isArray(response.data.payments)) {
                    // Format GetPaymentsResponse
                    return {
                        data: response.data.payments,
                        total: response.data.pagination?.total || response.data.payments.length,
                    };
                }
                // Fallback pour d'autres formats possibles
                if (response.data.data && response.data.data.payments) {
                    return {
                        data: response.data.data.payments,
                        total: response.data.data.pagination?.total || response.data.data.payments.length,
                    };
                }
                if (Array.isArray(response.data)) {
                    return {
                        data: response.data,
                        total: response.data.length,
                    };
                }
            }

            // Format standard pour les autres ressources
            if (response.data.data && typeof response.data.total === 'number') {
                return {
                    data: response.data.data,
                    total: response.data.total,
                };
            }

            return {
                data: Array.isArray(response.data) ? response.data : [],
                total: Array.isArray(response.data) ? response.data.length : 0,
            };
        } catch (error: any) {
            console.error(`Error fetching ${resource}:`, error);
            // En cas d'erreur, retourner un tableau vide plutôt que de planter
            return {
                data: [],
                total: 0,
            };
        }
    },

    getOne: async (params) => {
        const { resource, id } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.getOne(params);
        }

        const mapping = resourceToService[resource];
        const baseURL = mapping.serviceUrl;
        const endpoint = mapping.endpoint;
        const url = `${baseURL}/${endpoint}/${id}`;

        try {
            const { data } = await axiosInstance.get(url);
            return { data };
        } catch (error: any) {
            console.error(`Error fetching ${resource} ${id}:`, error);
            throw error;
        }
    },

    create: async (params) => {
        const { resource, variables } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.create(params);
        }

        const mapping = resourceToService[resource];
        const baseURL = mapping.serviceUrl;
        const endpoint = mapping.endpoint;
        const url = `${baseURL}/${endpoint}`;

        try {
            const { data } = await axiosInstance.post(url, variables);
            return { data };
        } catch (error: any) {
            console.error(`Error creating ${resource}:`, error);
            throw error;
        }
    },

    update: async (params) => {
        const { resource, id, variables } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.update(params);
        }

        const mapping = resourceToService[resource];
        const baseURL = mapping.serviceUrl;
        const endpoint = mapping.endpoint;
        const url = `${baseURL}/${endpoint}/${id}`;

        try {
            const { data } = await axiosInstance.put(url, variables);
            return { data };
        } catch (error: any) {
            console.error(`Error updating ${resource} ${id}:`, error);
            throw error;
        }
    },

    deleteOne: async (params) => {
        const { resource, id } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.deleteOne(params);
        }

        const mapping = resourceToService[resource];
        const baseURL = mapping.serviceUrl;
        const endpoint = mapping.endpoint;
        const url = `${baseURL}/${endpoint}/${id}`;

        try {
            const { data } = await axiosInstance.delete(url);
            return { data };
        } catch (error: any) {
            console.error(`Error deleting ${resource} ${id}:`, error);
            throw error;
        }
    },

    getApiUrl: () => "",

    custom: async (params) => {
        const { url, method, payload, headers, query } = params;

        const token = Cookies.get(TOKEN_KEY);
        const requestHeaders = {
            ...headers,
            Authorization: token ? `Bearer ${token}` : '',
        };

        // Construire l'URL avec query params si fournis
        let finalUrl = url;
        if (query) {
            const queryParams = new URLSearchParams();
            Object.entries(query).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    queryParams.append(key, String(value));
                }
            });
            const queryString = queryParams.toString();
            if (queryString) {
                finalUrl = `${url}${url.includes('?') ? '&' : '?'}${queryString}`;
            }
        }

        let response;
        try {
            switch (method) {
                case 'get':
                    response = await axios.get(finalUrl, { headers: requestHeaders });
                    break;
                case 'post':
                    response = await axios.post(finalUrl, payload, { headers: requestHeaders });
                    break;
                case 'put':
                    response = await axios.put(finalUrl, payload, { headers: requestHeaders });
                    break;
                case 'patch':
                    response = await axios.patch(finalUrl, payload, { headers: requestHeaders });
                    break;
                case 'delete':
                    response = await axios.delete(finalUrl, { headers: requestHeaders });
                    break;
                default:
                    throw new Error(`Unsupported method: ${method}`);
            }

            return { data: response.data };
        } catch (error: any) {
            console.error(`Custom request error (${method} ${finalUrl}):`, error);
            throw error;
        }
    },
};
