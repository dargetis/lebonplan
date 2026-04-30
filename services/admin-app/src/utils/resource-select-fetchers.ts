/**
 * Config pour ResourceSearchSelect en mode Refine useCustom / dataProvider.custom.
 * Les requêtes passent par le data provider (custom) → même instance Axios, auth, 401.
 */
import { USERS_SERVICE_URL, LOGISTICS_SERVICE_URL } from '@/config/services';

export type CustomSearchConfig = {
    url: string;
    method: 'get';
    config?: { query?: Record<string, string | number> };
};


export type ResourceSelectCustomFetchers = {
    getSearchConfig: (inputValue: string) => CustomSearchConfig;
    getGetOneConfig: (id: string) => CustomSearchConfig;
};

/** Users: search (GET .../users/search?q=...) et get one (GET .../users/:id). */
export function userSearchGetOneFetchers(
    baseUrl: string = USERS_SERVICE_URL
): ResourceSelectCustomFetchers {
    const searchUrl = `${baseUrl}/users/search`;
    return {
        getSearchConfig: (inputValue: string): CustomSearchConfig => ({
            url: searchUrl,
            method: 'get',
            config: { query: { q: inputValue, limit: 20 } },
        }),
        getGetOneConfig: (id: string): CustomSearchConfig => ({
            url: `${baseUrl}/users/${id}`,
            method: 'get',
        }),
    };
}

/** Relay-points d'une agence: search (GET .../agencies/:id/relay-points?q=...&limit=20) et get one par id. */
export function agencyRelayPointsFetchers(
    agencyId: string | undefined,
    baseUrl: string = LOGISTICS_SERVICE_URL
): ResourceSelectCustomFetchers {
    if (!agencyId) {
        return {
            getSearchConfig: () => ({ url: '', method: 'get' }),
            getGetOneConfig: () => ({ url: '', method: 'get' }),
        };
    }
    const listUrl = `${baseUrl}/agencies/${agencyId}/relay-points`;
    return {
        getSearchConfig: (inputValue: string): CustomSearchConfig => ({
            url: listUrl,
            method: 'get',
            config: { query: { q: inputValue, limit: 20 } },
        }),
        getGetOneConfig: (id: string): CustomSearchConfig => ({
            url: `${listUrl}/${id}`,
            method: 'get',
        }),
    };
}
