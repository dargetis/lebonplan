"use client";

import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import Cookies from "js-cookie";
import { TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY } from "@/config/services";
import { refreshAuthSession } from "./refresh-auth-session";

// État partagé pour éviter les rafraîchissements concurrents.
let isRefreshing = false;
let pendingRetries: Array<(token: string) => void> = [];

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const redirectToLogin = (): void => {
    if (typeof window === "undefined") return;

    Cookies.remove(TOKEN_KEY, { path: "/" });
    Cookies.remove(REFRESH_TOKEN_KEY, { path: "/" });
    Cookies.remove(USER_KEY, { path: "/" });

    const currentPath = window.location.pathname + window.location.search;
    const locale = window.location.pathname.split("/")[1] || "fr";
    const loginPath = `/${locale}/login`;

    if (!window.location.pathname.startsWith(loginPath)) {
        window.location.href = `${loginPath}?redirect=${encodeURIComponent(currentPath)}`;
    }
};

const axiosInstance: AxiosInstance = axios.create({
    adapter: "fetch",
});

// Injecte automatiquement le token Bearer.
axiosInstance.interceptors.request.use((config) => {
    const token = Cookies.get(TOKEN_KEY);
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

/**
 * Politique de gestion des erreurs :
 *
 * - 401 + refreshToken disponible → on tente UN refresh, on rejoue la requête.
 * - 401 sans refreshToken OU refresh échoué → logout + redirect login.
 * - 401 sur la requête déjà rejouée (`_retried`) → logout (le nouveau token
 *   a aussi été rejeté → la session est vraiment morte côté backend).
 * - Tout le reste (erreurs réseau, 5xx, timeout, 502/503 du serveur prod
 *   surchargé, etc.) → on propage l'erreur SANS toucher aux cookies. Sinon
 *   un simple downtime backend déconnecte tous les utilisateurs.
 */
axiosInstance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const originalRequest = error.config as RetriableConfig | undefined;
        const status = error.response?.status;

        if (!originalRequest || status !== 401) {
            return Promise.reject(error);
        }

        if (originalRequest._retried) {
            return Promise.reject(error);
        }

        const refreshToken = Cookies.get(REFRESH_TOKEN_KEY);
        if (!refreshToken) {
            redirectToLogin();
            return Promise.reject(error);
        }

        originalRequest._retried = true;

        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                pendingRetries.push((newToken: string) => {
                    if (!newToken) {
                        reject(error);
                        return;
                    }
                    originalRequest.headers.Authorization = `Bearer ${newToken}`;
                    resolve(axiosInstance(originalRequest));
                });
            });
        }

        isRefreshing = true;

        try {
            await refreshAuthSession();
            const newToken = Cookies.get(TOKEN_KEY) ?? "";
            isRefreshing = false;

            const queue = pendingRetries;
            pendingRetries = [];
            queue.forEach((cb) => cb(newToken));

            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return axiosInstance(originalRequest);
        } catch (refreshError) {
            isRefreshing = false;
            const queue = pendingRetries;
            pendingRetries = [];
            queue.forEach((cb) => cb(""));

            // Le refresh a échoué : on ne peut plus authentifier l'utilisateur,
            // logout est inévitable. On log clairement la cause pour faciliter
            // le diagnostic en prod (visible dans la console navigateur).
            // eslint-disable-next-line no-console
            console.warn("[auth] refresh failed, logging out", refreshError);
            redirectToLogin();
            return Promise.reject(error);
        }
    },
);

export { axiosInstance };
