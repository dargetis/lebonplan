"use client";

import axios, { AxiosInstance } from "axios";
import Cookies from "js-cookie";
import { TOKEN_KEY, USER_KEY } from "@/config/services";

// Flag pour éviter les redirections multiples en cas d'erreurs 401 en cascade
let isHandling401 = false;

// Configuration Axios avec authentification + adapter fetch natif (aligné navigateur/Node 18+)
const axiosInstance: AxiosInstance = axios.create({
    adapter: "fetch",
});

// Intercepteur de requête : ajoute automatiquement le token
axiosInstance.interceptors.request.use((config) => {
    // Récupérer le token depuis les cookies
    const token = Cookies.get(TOKEN_KEY);

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// Intercepteur de réponse : gère les erreurs 401 de manière centralisée
axiosInstance.interceptors.response.use(
    (response) => {
        // Réinitialiser le flag si on reçoit une réponse valide
        isHandling401 = false;
        return response;
    },
    (error) => {
        // Réinitialiser le flag si on reçoit une réponse valide (non-401)
        if (error.response && error.response.status !== 401) {
            isHandling401 = false;
        }

        // Gérer UNIQUEMENT les erreurs 401 (token invalide ou expiré)
        // Ne PAS gérer les 404, 403, 500, etc.
        if (error.response?.status === 401 && !isHandling401) {
            isHandling401 = true;

            // Supprimer le token et les données utilisateur
            Cookies.remove(TOKEN_KEY);
            Cookies.remove(USER_KEY);

            // Rediriger vers la page de connexion
            // Utiliser window.location pour forcer une redirection complète
            if (typeof window !== 'undefined') {
                const currentPath = window.location.pathname;
                const locale = currentPath.split('/')[1] || 'fr';
                window.location.href = `/${locale}/login?redirect=${encodeURIComponent(currentPath)}`;
            }

            // Rejeter l'erreur pour arrêter la propagation
            return Promise.reject({
                ...error,
                is401Error: true,
                message: 'Token invalide ou expiré. Veuillez vous reconnecter.',
            });
        }

        // Pour les autres erreurs, les propager normalement
        return Promise.reject(error);
    }
);

// Export explicite
export { axiosInstance };
