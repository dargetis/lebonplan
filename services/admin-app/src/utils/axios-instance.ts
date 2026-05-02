"use client";

import axios, { AxiosInstance } from "axios";
import Cookies from "js-cookie";
import { TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY } from "@/config/services";
import { refreshAuthSession } from "./refresh-auth-session";

// Évite les rafraîchissements et redirections en cascade
let isRefreshing = false;
let pendingRetries: Array<(token: string) => void> = [];

const redirectToLogin = (): void => {
    if (typeof window === "undefined") return;

    Cookies.remove(TOKEN_KEY);
    Cookies.remove(REFRESH_TOKEN_KEY);
    Cookies.remove(USER_KEY);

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

// Injecte automatiquement le token Bearer
axiosInstance.interceptors.request.use((config) => {
    const token = Cookies.get(TOKEN_KEY);
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Gestion centralisée des 401 : refresh d'abord, redirect ensuite
axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status !== 401 || originalRequest._retried) {
            return Promise.reject(error);
        }

        // Marque la requête pour ne pas boucler
        originalRequest._retried = true;

        if (isRefreshing) {
            // Mettre en attente jusqu'à ce que le refresh en cours se termine
            return new Promise((resolve, reject) => {
                pendingRetries.push((newToken: string) => {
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

            // Débloquer les requêtes en attente
            pendingRetries.forEach((cb) => cb(newToken));
            pendingRetries = [];

            // Relancer la requête originale avec le nouveau token
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return axiosInstance(originalRequest);
        } catch {
            isRefreshing = false;
            pendingRetries = [];
            redirectToLogin();
            return Promise.reject(error);
        }
    },
);

export { axiosInstance };
