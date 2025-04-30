// Version à copier
// src/providers/data-provider/index.ts
import { DataProvider, GetListParams } from "@refinedev/core";
import { mockData } from "./mock-data";

/**
 * Data provider pour le mode développement avec données mockées
 */
const mockDataProvider = (): DataProvider => ({
    getList: async ({ resource, pagination, filters, sorters }) => {
        // Sélectionner les données selon la ressource
        let data = [];

        switch (resource) {
            case "users":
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
                    const value = item[filter.field];

                    // Différents types de filtrage selon l'opérateur
                    switch (filter.operator) {
                        case "eq":
                            // Pour les tableaux (comme roles), on vérifie si la valeur est incluse
                            if (Array.isArray(value)) {
                                return value.includes(filter.value);
                            }
                            return value === filter.value;
                        case "ne":
                            return value !== filter.value;
                        case "lt":
                            return value < filter.value;
                        case "gt":
                            return value > filter.value;
                        case "lte":
                            return value <= filter.value;
                        case "gte":
                            return value >= filter.value;
                        case "contains":
                            return String(value).toLowerCase().includes(String(filter.value).toLowerCase());
                        case "startswith":
                            return String(value).toLowerCase().startsWith(String(filter.value).toLowerCase());
                        case "endswith":
                            return String(value).toLowerCase().endsWith(String(filter.value).toLowerCase());
                        default:
                            return true;
                    }
                });
            });
        }

        // Appliquer les tris
        if (sorters && sorters.length > 0) {
            data = [...data].sort((a, b) => {
                for (const sorter of sorters) {
                    const valueA = a[sorter.field];
                    const valueB = b[sorter.field];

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

        // Pagination
        const total = data.length;

        if (pagination) {
            const start = (pagination.current - 1) * pagination.pageSize;
            const end = start + pagination.pageSize;
            data = data.slice(start, end);
        }

        return {
            data,
            total,
        };
    },

    getOne: async ({ resource, id }) => {
        let data;

        switch (resource) {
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
            data,
        };
    },

    create: async ({ resource, variables }) => {
        // Pour le mode mock, nous simulons simplement la création
        // Dans une application réelle, vous feriez un appel API

        const id = Math.floor(Math.random() * 10000);
        const newItem = {
            id,
            ...variables,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        return {
            data: newItem,
        };
    },

    update: async ({ resource, id, variables }) => {
        // Simuler une mise à jour
        // Dans une application réelle, vous feriez un appel API

        let data;

        switch (resource) {
            case "users":
                data = { ...mockData.users.find(item => item.id === Number(id)), ...variables };
                break;
            case "announcements":
                data = { ...mockData.announcements.find(item => item.id === id), ...variables };
                break;
            case "transactions":
                data = { ...mockData.transactions.find(item => item.id === id), ...variables };
                break;
            case "deliveries":
                data = { ...mockData.deliveries.find(item => item.id === id), ...variables };
                break;
            case "ads":
                data = { ...mockData.ads.find(item => item.id === id), ...variables };
                break;
            case "payments":
                data = { ...mockData.payments.find(item => item.id === id), ...variables };
                break;
            case "transporters":
                data = { ...mockData.transporters.find(item => item.id === Number(id)), ...variables };
                break;
            case "depots":
                data = { ...mockData.depots.find(item => item.id === Number(id)), ...variables };
                break;
            default:
                throw new Error(`Resource ${resource} not supported`);
        }

        if (!data) {
            throw new Error(`${resource} with id ${id} not found`);
        }

        return {
            data: {
                ...data,
                updatedAt: new Date().toISOString(),
            },
        };
    },

    deleteOne: async ({ resource, id }) => {
        // Simuler une suppression
        // Dans une application réelle, vous feriez un appel API

        let data;

        switch (resource) {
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
            data,
        };
    },

    getApiUrl: () => {
        // Cette méthode n'est pas pertinente pour le mock provider
        return "";
    },

    custom: async ({ url, method, filters, sorters, payload, query, headers }) => {
        // Simulation de requêtes personnalisées
        console.log(`Custom request: ${method} ${url}`);

        return {
            data: {},
        };
    },
});

/**
 * Sélection du data provider selon l'environnement
 */
export const dataProvider = mockDataProvider();