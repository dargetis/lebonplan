"use client";

import { DataProvider, GetListParams, GetListResponse, BaseRecord } from "@refinedev/core";
import { dataProvider as mockDataProvider } from "./index";
import { axiosInstance } from "@/utils/axios-instance";
import {
    USERS_SERVICE_URL,
    LOGISTICS_SERVICE_URL,
    ANNOUNCEMENTS_SERVICE_URL,
    ESCROW_SALES_SERVICE_URL,
    PAYMENTS_SERVICE_URL,
    NOTIFICATIONS_SERVICE_URL,
} from "@/config/services";

// Mapping des resources vers les services et leurs endpoints
interface ResourceMapping {
    serviceUrl: string;
    endpoint: string; // Endpoint spécifique (peut différer du nom de la ressource)
}

const resourceToService: Record<string, ResourceMapping> = {
    roles: { serviceUrl: USERS_SERVICE_URL, endpoint: 'roles' },
    'users-search': { serviceUrl: USERS_SERVICE_URL, endpoint: 'users/search' },
    users: { serviceUrl: USERS_SERVICE_URL, endpoint: 'users' },
    // agencies pour admin utilise l'endpoint "admin/agencies" pour la gestion globale admin
    agencies: { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'admin/agencies' },
    // transporters pour admin utilise l'endpoint "admin/transporters" pour la gestion globale admin
    transporters: { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'admin/transporters' },
    // relay-points pour les utilisateurs normaux (agency_owner, etc.)
    'relay-points': { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'relay-points' },
    // depots utilise l'endpoint "admin/relay-points" pour la gestion globale admin
    depots: { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'admin/relay-points' },
    announcements: { serviceUrl: ANNOUNCEMENTS_SERVICE_URL, endpoint: 'announcements' },
    'announcement-categories': { serviceUrl: ANNOUNCEMENTS_SERVICE_URL, endpoint: 'categories' },
    // Slides du carousel de la home (admin) — backend: announcements-service/admin/homepage/carousel
    'homepage-carousel': { serviceUrl: ANNOUNCEMENTS_SERVICE_URL, endpoint: 'admin/homepage/carousel' },
    // Commandes utilise l'endpoint "admin/orders" dans escrow-sales-service (pour admin)
    commandes: { serviceUrl: ESCROW_SALES_SERVICE_URL, endpoint: 'admin/orders' },
    // Deliveries utilise l'endpoint "admin/deliveries" dans logistics-service (pour admin)
    deliveries: { serviceUrl: LOGISTICS_SERVICE_URL, endpoint: 'admin/deliveries' },
    // Payments utilise l'endpoint "admin/payments" dans payments-service (pour admin)
    payments: { serviceUrl: PAYMENTS_SERVICE_URL, endpoint: 'admin/payments' },
    // Notifications utilise l'endpoint "notifications/me" dans notifications-service
    notifications: { serviceUrl: NOTIFICATIONS_SERVICE_URL, endpoint: 'notifications/me' },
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
            // Commandes, deliveries, payments et notifications utilisent offset
            if (resource === 'commandes' || resource === 'deliveries' || resource === 'payments' || resource === 'notifications') {
                const offset = (pagination.currentPage - 1) * (pagination.pageSize || 10);
                params.append('offset', String(offset));
            } else if (resource === 'announcements' || resource === 'users-search') {
                // Les annonces et recherche utilisateurs utilisent 'page' directement
                params.append('page', String(pagination.currentPage));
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
                // Pour les annonces, gérer les filtres spécifiques
                // Note: L'API des annonces n'accepte pas le paramètre 'status'
                // Les filtres supportés sont: keyword, categoryIds (tableau), minPrice, maxPrice, city, district, sellerId
                if (resource === 'announcements') {
                    if (filter.field === 'keyword' && filter.operator === 'contains') {
                        params.append('keyword', String(filter.value));
                    } else if (filter.field === 'categoryId' && (filter.operator === 'in' || filter.operator === 'eq') && (Array.isArray(filter.value) ? filter.value.length > 0 : filter.value)) {
                        const ids = Array.isArray(filter.value) ? (filter.value as string[]).filter(Boolean) : [String(filter.value)];
                        if (ids.length > 0) {
                            params.append('categoryIds', ids.join(','));
                        }
                    } else if (filter.field === 'price' && filter.operator === 'between' && Array.isArray(filter.value)) {
                        if (filter.value[0] !== undefined) {
                            params.append('minPrice', String(filter.value[0]));
                        }
                        if (filter.value[1] !== undefined) {
                            params.append('maxPrice', String(filter.value[1]));
                        }
                    } else if (filter.field === 'condition' && filter.operator === 'in' && Array.isArray(filter.value)) {
                        // Frontend envoie ['new','used','vintage'] -> backend attend 'Neuf,Occasion,Vintage'
                        const map: Record<string, string> = { new: 'Neuf', used: 'Occasion', vintage: 'Vintage' };
                        const backendValues = (filter.value as string[]).map((v) => map[v] ?? v).filter(Boolean);
                        if (backendValues.length > 0) {
                            params.append('condition', backendValues.join(','));
                        }
                    }
                } else if (resource === 'users-search') {
                    if (filter.field === 'roles' && filter.operator === 'eq') {
                        params.append('role', String(filter.value));
                    } else if (filter.field === 'keyword' && filter.operator === 'contains') {
                        params.append('q', String(filter.value));
                    }
                } else {
                    // Pour les autres ressources, utiliser le paramètre status
                    if (filter.field === 'status' && filter.operator === 'eq') {
                        params.append('status', String(filter.value));
                    } else if (filter.field === 'kycStatus' && filter.operator === 'eq') {
                        params.append('kycStatus', String(filter.value));
                    }
                }
            }
        });
    }

    // Sorters
    if (sorters && sorters.length > 0) {
        const sorter = sorters[0];
        if (sorter.field) {
            if (resource === 'announcements') {
                params.append('orderBy', sorter.field === 'createdAt' ? 'createdAt' : 'price');
                params.append('sortOrder', sorter.order === 'asc' ? 'asc' : 'desc');
            } else {
                params.append('order', sorter.field);
                params.append('sort', sorter.order || 'asc');
            }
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

            // Gestion spéciale pour users-search (structure { data, total, page, limit })
            if (resource === 'users-search') {
                if (response.data.data && Array.isArray(response.data.data) && typeof response.data.total === 'number') {
                    return {
                        data: response.data.data,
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

            // Gestion spéciale pour agencies (admin/agencies)
            // Logistics GET /admin/agencies retourne Agency[]
            if (resource === 'agencies') {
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

            // Gestion spéciale pour transporters (admin/transporters)
            // Logistics GET /admin/transporters retourne Transporter[]
            if (resource === 'transporters') {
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

            // Gestion spéciale pour notifications
            // Notifications-service GET /notifications/me retourne { notifications: Notification[], pagination: { total, limit, offset, hasMore } }
            if (resource === 'notifications') {
                if (response.data.notifications && Array.isArray(response.data.notifications)) {
                    return {
                        data: response.data.notifications,
                        total: response.data.pagination?.total || response.data.notifications.length,
                    };
                }
                // Fallback
                if (Array.isArray(response.data)) {
                    return {
                        data: response.data,
                        total: response.data.length,
                    };
                }
            }

            // Gestion spéciale pour announcement-categories : GET /categories retourne un arbre (tableau)
            if (resource === 'announcement-categories') {
                const raw = response.data?.data ?? response.data;
                const tree = Array.isArray(raw) ? raw : [];
                const count = (arr: any[]): number =>
                    arr.reduce((n, c) => n + 1 + (c.children ? count(c.children) : 0), 0);
                return {
                    data: tree,
                    total: count(tree),
                };
            }

            // Carousel de la homepage : enveloppe apiResponse({ data: CarouselSlide[] })
            if (resource === 'homepage-carousel') {
                const raw = response.data?.data ?? response.data;
                const list = Array.isArray(raw) ? raw : [];
                return { data: list as TData[], total: list.length };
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
            // Si c'est une erreur 401, la laisser se propager pour déclencher la déconnexion
            if (error.is401Error || error.response?.status === 401) {
                throw error;
            }

            console.error(`Error fetching ${resource}:`, error);
            // En cas d'erreur autre que 401, retourner un tableau vide plutôt que de planter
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
            const response = await axiosInstance.get(url);
            // announcement-categories GET /:id retourne { category, parents }
            if (resource === 'announcement-categories') {
                const data = response.data?.category ?? response.data?.data?.category ?? response.data;
                return { data };
            }
            // homepage-carousel : enveloppe apiResponse({ data: CarouselSlide })
            if (resource === 'homepage-carousel') {
                const data = response.data?.data ?? response.data;
                return { data };
            }
            const { data } = response;
            return { data };
        } catch (error: any) {
            // Si c'est une erreur 401, la laisser se propager
            if (error.is401Error || error.response?.status === 401) {
                throw error;
            }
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
            // announcement-categories : création avec FormData si image (fichier) fourni
            if (resource === 'announcement-categories') {
                type AnnouncementCategoryVariables = {
                    name?: string;
                    description?: string;
                    parentId?: string | number;
                    image?: File | null;
                };
                const catVars = variables as AnnouncementCategoryVariables | undefined;
                const hasFile = catVars?.image instanceof File;
                if (hasFile) {
                    const formData = new FormData();
                    formData.append('name', String(catVars?.name ?? ''));
                    if (catVars?.description) formData.append('description', String(catVars.description));
                    if (catVars?.parentId) formData.append('parentId', String(catVars.parentId));
                    formData.append('image', catVars.image as File);
                    const res = await axiosInstance.post(url, formData);
                    const data = res.data?.data ?? res.data;
                    return { data };
                }
            }
            const res = await axiosInstance.post(url, variables);
            // homepage-carousel : enveloppe apiResponse({ data })
            if (resource === 'homepage-carousel') {
                const data = res.data?.data ?? res.data;
                return { data };
            }
            return { data: res.data };
        } catch (error: any) {
            // Si c'est une erreur 401, la laisser se propager
            if (error.is401Error || error.response?.status === 401) {
                throw error;
            }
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

        // users-service, announcement-categories et homepage-carousel utilisent PATCH
        const usePatch = resource === 'users' || resource === 'announcement-categories' || resource === 'homepage-carousel';
        const method = usePatch ? 'patch' as const : 'put';
        try {
            // announcement-categories : mise à jour avec FormData si image fourni
            if (resource === 'announcement-categories' && (variables as any)?.image instanceof File) {
                type AnnouncementCategoryVariables = {
                    name?: string;
                    parentId?: string | number;
                    image?: File | null;
                };
                const catVars = variables as AnnouncementCategoryVariables | undefined;
                const formData = new FormData();
                formData.append('name', String(catVars?.name ?? ''));
                formData.append('parentId', String(catVars?.parentId ?? ''));
                formData.append('image', catVars?.image as File);
                const res = await axiosInstance.patch(url, formData);
                const data = res.data?.data ?? res.data;
                return { data };
            }
            const res = method === 'patch'
                ? await axiosInstance.patch(url, variables)
                : await axiosInstance.put(url, variables);
            // homepage-carousel : enveloppe apiResponse({ data })
            if (resource === 'homepage-carousel') {
                const data = res.data?.data ?? res.data;
                return { data };
            }
            return { data: res.data };
        } catch (error: any) {
            // Si c'est une erreur 401, la laisser se propager
            if (error.is401Error || error.response?.status === 401) {
                throw error;
            }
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
            // Si c'est une erreur 401, la laisser se propager
            if (error.is401Error || error.response?.status === 401) {
                throw error;
            }
            console.error(`Error deleting ${resource} ${id}:`, error);
            throw error;
        }
    },

    getApiUrl: () => "",

    custom: async (params) => {
        const { url, method, payload, headers, query } = params;
        const metaHeaders =
            typeof params === 'object' && params !== null && 'meta' in params
                ? ((params as { meta?: { headers?: Record<string, string> } }).meta?.headers ?? {})
                : {};

        // Construire les headers - axiosInstance ajoutera automatiquement le token via l'intercepteur
        const requestHeaders = {
            ...headers,
            ...metaHeaders,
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
                    response = await axiosInstance.get(finalUrl, { headers: requestHeaders });
                    break;
                case 'post':
                    response = await axiosInstance.post(finalUrl, payload, { headers: requestHeaders });
                    break;
                case 'put':
                    response = await axiosInstance.put(finalUrl, payload, { headers: requestHeaders });
                    break;
                case 'patch':
                    response = await axiosInstance.patch(finalUrl, payload, { headers: requestHeaders });
                    break;
                case 'delete':
                    response = await axiosInstance.delete(finalUrl, { headers: requestHeaders });
                    break;
                default:
                    throw new Error(`Unsupported method: ${method}`);
            }

            return { data: response.data };
        } catch (error: any) {
            // Si c'est une erreur 401, la laisser se propager
            if (error.is401Error || error.response?.status === 401) {
                throw error;
            }
            console.error(`Custom request error (${method} ${finalUrl}):`, error);
            throw error;
        }
    },
};
