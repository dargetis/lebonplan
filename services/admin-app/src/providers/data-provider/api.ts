"use client";

import { DataProvider } from "@refinedev/core";
import axios from "axios";
import Cookies from "js-cookie";
import { dataProvider as mockDataProvider } from "./index";
import { USERS_SERVICE_URL, LOGISTICS_SERVICE_URL, ANNOUNCEMENTS_SERVICE_URL, TOKEN_KEY } from "@/config/services";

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

// Mapping des resources vers les services (seulement les ressources migrées)
const resourceToService: Record<string, string> = {
    roles: USERS_SERVICE_URL,
    users: USERS_SERVICE_URL,
    agencies: LOGISTICS_SERVICE_URL,
    transporters: LOGISTICS_SERVICE_URL,
    'relay-points': LOGISTICS_SERVICE_URL,
    'agency-pricings': LOGISTICS_SERVICE_URL,
    announcements: ANNOUNCEMENTS_SERVICE_URL,
};

// Helper pour vérifier si une ressource est migrée vers une vraie API
const isApiResource = (resource: string): boolean => {
    return resource in resourceToService;
};

// Data provider combiné : API pour les ressources migrées, mock pour les autres
export const dataProvider: DataProvider = {
    getList: async (params) => {
        const { resource, pagination, sorters, filters } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.getList(params);
        }

        const baseURL = resourceToService[resource];
        const url = `${baseURL}/${resource}`;

        // Construire les query params pour pagination
        const queryParams = new URLSearchParams();
        if (pagination) {
            if (pagination.currentPage) {
                queryParams.append('page', String(pagination.currentPage));
            }
            if (pagination.pageSize) {
                queryParams.append('limit', String(pagination.pageSize));
            }
        }

        const fullUrl = queryParams.toString() ? `${url}?${queryParams}` : url;
        const response = await axiosInstance.get(fullUrl);

        // Si le backend retourne { data, total }, utilise-le directement
        // Sinon assume que response.data est l'array et calcule total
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
    },

    getOne: async (params) => {
        const { resource, id } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.getOne(params);
        }

        const baseURL = resourceToService[resource];
        const url = `${baseURL}/${resource}/${id}`;
        const { data } = await axiosInstance.get(url);

        return { data };
    },

    create: async (params) => {
        const { resource, variables } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.create(params);
        }

        const baseURL = resourceToService[resource];
        const url = `${baseURL}/${resource}`;
        const { data } = await axiosInstance.post(url, variables);

        return { data };
    },

    update: async (params) => {
        const { resource, id, variables } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.update(params);
        }

        const baseURL = resourceToService[resource];
        const url = `${baseURL}/${resource}/${id}`;
        const { data } = await axiosInstance.put(url, variables);

        return { data };
    },

    deleteOne: async (params) => {
        const { resource, id } = params;

        if (!isApiResource(resource)) {
            return mockDataProvider.deleteOne(params);
        }

        const baseURL = resourceToService[resource];
        const url = `${baseURL}/${resource}/${id}`;
        const { data } = await axiosInstance.delete(url);

        return { data };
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
    },
};
