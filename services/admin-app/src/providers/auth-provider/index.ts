// Version à copier
// src/providers/auth-provider/index.ts
import { AuthBindings } from "@refinedev/core";
import axios from "axios";
import Cookies from "js-cookie";

export const TOKEN_KEY = "auth-token";
export const USER_KEY = "auth-user";

type User = {
    id: number;
    email: string;
    roles: string[];
};

/**
 * Fournisseur d'authentification personnalisé pour Refine
 */
export const authProvider: AuthBindings = {
    login: async ({ email, password }: { email: string; password: string }) => {
        try {
            // Pour l'environnement de développement, utilisation d'identifiants de test
            if (/* process.env.NODE_ENV === "development" && */ email === "admin@lebonplan.cm" && password === "password") {
                const mockUser: User = {
                    id: 1,
                    email: "admin@lebonplan.com",
                    roles: ["admin"],
                };

                // Sauvegarde des informations dans les cookies
                Cookies.set(TOKEN_KEY, "mock-token-for-development");
                Cookies.set(USER_KEY, JSON.stringify(mockUser));

                return {
                    success: true,
                    redirectTo: "/fr/dashboard",
                };
            }

            // Requête au service d'authentification
            const response = await axios.post("/api/auth/login", { email, password });

            // En cas de succès, stockage du token et des informations utilisateur
            if (response.data.token) {
                Cookies.set(TOKEN_KEY, response.data.token);
                Cookies.set(USER_KEY, JSON.stringify(response.data.user));
                return {
                    success: true,
                    redirectTo: "/fr/dashboard",
                };
            }

            return {
                success: false,
                error: {
                    name: "LoginError",
                    message: "Identifiants invalides",
                },
            };
        } catch (error) {
            return {
                success: false,
                error: {
                    name: "LoginError",
                    message: "Une erreur est survenue lors de la connexion",
                },
            };
        }
    },

    logout: async () => {
        // Suppression des cookies d'authentification
        Cookies.remove(TOKEN_KEY);
        Cookies.remove(USER_KEY);

        return {
            success: true,
            redirectTo: "/fr/login",
        };
    },

    check: async () => {
        // Vérification de la présence d'un token d'authentification
        const token = Cookies.get(TOKEN_KEY);

        if (token) {
            return {
                authenticated: true,
            };
        }

        return {
            authenticated: false,
            redirectTo: "/fr/login",
            error: {
                name: "AuthenticationError",
                message: "Veuillez vous connecter pour accéder à cette page",
            },
        };
    },

    getPermissions: async () => {
        // Récupération des rôles de l'utilisateur pour les permissions
        const user = Cookies.get(USER_KEY);

        if (user) {
            const parsedUser = JSON.parse(user) as User;
            return parsedUser.roles;
        }

        return null;
    },

    getIdentity: async () => {
        // Récupération des informations de l'utilisateur connecté
        const user = Cookies.get(USER_KEY);

        if (user) {
            const parsedUser = JSON.parse(user) as User;
            return parsedUser;
        }

        return null;
    },

    onError: async (error) => {
        // Gestion des erreurs d'authentification
        const status = error?.response?.status;

        if (status === 401) {
            // Si le token est expiré ou invalide, déconnexion
            Cookies.remove(TOKEN_KEY);
            Cookies.remove(USER_KEY);

            return {
                error: {
                    name: "AuthenticationError",
                    message: "Votre session a expiré",
                },
                logout: true,
                redirectTo: "/fr/login",
            };
        }

        return { error };
    },
};