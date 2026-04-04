// Version à copier
// src/providers/auth-provider/index.ts
import { AuthProvider } from "@refinedev/core";
import axios from "axios";
import Cookies from "js-cookie";
import { axiosInstance } from "@/utils/axios-instance";
import {
    USERS_SERVICE_URL,
    TOKEN_KEY,
    USER_KEY,
} from "@/config/services";
import type { User } from "@/models";
import { UserRole } from "@/models";
import { SESSION_CONTEXT_STORAGE_KEY } from "@/stores/session-context.store";

/**
 * Fournisseur d'authentification personnalisé pour Refine
 */
export const authProvider: AuthProvider = {
    login: async ({ email, password }: { email: string; password: string }) => {
        try {
            // Requête au service d'authentification Users Service
            const response = await axios.post(`${USERS_SERVICE_URL}/auth/login`, {
                email,
                password
            }, {
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            // En cas de succès, stockage du token et des informations utilisateur
            if (response.data.data?.token) {
                const { token, user } = response.data.data;

                if (typeof window !== 'undefined') {
                    localStorage.removeItem(SESSION_CONTEXT_STORAGE_KEY);
                }
                Cookies.set(TOKEN_KEY, token);
                Cookies.set(USER_KEY, JSON.stringify(user));

                // On entre toujours par /session dès qu'un rôle métier existe.
                // La page session décide ensuite du bon contexte actif ou du redirect final.
                let redirectTo = "/fr/dashboard";
                const userRoles = Array.isArray(user.roles)
                    ? user.roles
                          .map((r: { roleName?: string } | string) => (typeof r === "string" ? r : (r as { roleName?: string })?.roleName))
                          .filter(Boolean) as string[]
                    : [];
                const nonUserRoles = Array.from(new Set(userRoles.filter((role) => role !== UserRole.USER)));

                if (nonUserRoles.length > 0) {
                    redirectTo = "/fr/session";
                }

                return {
                    success: true,
                    redirectTo,
                };
            }

            return {
                success: false,
                error: {
                    name: "LoginError",
                    message: "Identifiants invalides",
                },
            };
        } catch (error: any) {
            console.error("Login error:", error);

            // Gestion des erreurs spécifiques
            let errorMessage = "Une erreur est survenue lors de la connexion";

            if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.response?.status === 404) {
                errorMessage = "Identifiants invalides";
            } else if (error.response?.status === 401) {
                errorMessage = "Email non vérifié";
            }

            return {
                success: false,
                error: {
                    name: "LoginError",
                    message: errorMessage,
                },
            };
        }
    },

    logout: async () => {
        try {
            // Suppression des cookies d'authentification
            Cookies.remove(TOKEN_KEY);
            Cookies.remove(USER_KEY);

            // Nettoyage du contexte de session persistant
            if (typeof window !== 'undefined') {
                localStorage.removeItem(TOKEN_KEY);
                localStorage.removeItem(USER_KEY);
                localStorage.removeItem(SESSION_CONTEXT_STORAGE_KEY);
                localStorage.removeItem("selected-transporter-id");
                localStorage.removeItem("selected-relay-point-id");
            }

            return {
                success: true,
                redirectTo: "/fr/login",
            };
        } catch (error) {
            console.error("Erreur lors de la déconnexion:", error);

            // Même en cas d'erreur, on force la suppression des cookies et du contexte
            Cookies.remove(TOKEN_KEY);
            Cookies.remove(USER_KEY);
            if (typeof window !== 'undefined') {
                localStorage.removeItem(SESSION_CONTEXT_STORAGE_KEY);
                localStorage.removeItem("selected-transporter-id");
                localStorage.removeItem("selected-relay-point-id");
            }

            return {
                success: true,
                redirectTo: "/fr/login",
            };
        }
    },

    forgotPassword: async ({ email }: { email: string }) => {
        try {
            // Utiliser axios directement car c'est un endpoint public (pas de token requis)
            const response = await axios.post(`${USERS_SERVICE_URL}/auth/forget-password/email`, {
                email
            }, {
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            // Note: Le backend retourne un status HTTP 201, mais dans le body de la réponse,
            // il y a un champ statusCode: 200
            if (response.data.statusCode === 200) {
                return {
                    success: true,
                    successNotification: {
                        message: response.data.message || "Code envoyé par email",
                        description: "Vérifiez votre boîte email pour le code de réinitialisation"
                    }
                };
            }

            return {
                success: false,
                error: {
                    name: "ForgotPasswordError",
                    message: response.data.message || "Erreur lors de l'envoi du code"
                }
            };
        } catch (error: any) {
            console.error("Forgot password error:", error);
            return {
                success: false,
                error: {
                    name: "ForgotPasswordError",
                    message: error.response?.data?.message || "Erreur lors de l'envoi du code"
                }
            };
        }
    },

    updatePassword: async ({ newPassword, token }: { newPassword: string; token?: string }) => {
        try {
            // Vérifier si on est côté client
            if (typeof window === 'undefined') {
                return {
                    success: false,
                    error: {
                        name: "UpdatePasswordError",
                        message: "Cette opération doit être effectuée côté client"
                    }
                };
            }

            const resetToken = token || localStorage.getItem('resetToken');

            console.log('UpdatePassword - resetToken:', resetToken);
            console.log('UpdatePassword - localStorage keys:', Object.keys(localStorage));
            console.log('UpdatePassword - localStorage resetToken value:', localStorage.getItem('resetToken'));

            if (!resetToken) {
                return {
                    success: false,
                    error: {
                        name: "UpdatePasswordError",
                        message: "Token de réinitialisation manquant. Veuillez recommencer le processus."
                    }
                };
            }

            const response = await axios.post(`${USERS_SERVICE_URL}/auth/forget-password/reset`, {
                newPassword
            }, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${resetToken}`
                }
            });

            // Note: Le backend retourne un status HTTP 201, mais dans le body de la réponse,
            // il y a un champ statusCode: 200
            if (response.data.statusCode === 200) {
                // Nettoyer le token de reset
                localStorage.removeItem('resetToken');

                return {
                    success: true,
                    redirectTo: "/fr/login",
                    successNotification: {
                        message: response.data.message || "Mot de passe réinitialisé",
                        description: "Vous pouvez maintenant vous connecter avec votre nouveau mot de passe"
                    }
                };
            }

            return {
                success: false,
                error: {
                    name: "UpdatePasswordError",
                    message: response.data.message || "Erreur lors de la réinitialisation"
                }
            };
        } catch (error: any) {
            console.error("Update password error:", error);
            return {
                success: false,
                error: {
                    name: "UpdatePasswordError",
                    message: error.response?.data?.message || "Erreur lors de la réinitialisation"
                }
            };
        }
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
            return JSON.parse(user) as User;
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
