import { AuthProvider } from "@refinedev/core";
import axios from "axios";
import Cookies from "js-cookie";
import {
    USERS_SERVICE_URL,
    TOKEN_KEY,
    REFRESH_TOKEN_KEY,
    USER_KEY,
    REDIRECT_AFTER_LOGIN_KEY,
} from "@/config/services";
import type { User } from "@/models";
import { UserRole } from "@/models";
import { SESSION_CONTEXT_STORAGE_KEY } from "@/stores/session-context.store";

const getLocale = (): string => {
    if (typeof window === "undefined") return "fr";
    return window.location.pathname.split("/")[1] || "fr";
};

/**
 * Options par défaut pour TOUS les cookies d'auth.
 *
 * - `path: '/'` (explicite) : le cookie est lisible sur toutes les routes.
 *   Sans ça, certains environnements posent le cookie sur le path courant
 *   (ex: `/fr/login`), ce qui le rend invisible sur les autres pages.
 * - `expires: 7` jours : assez long pour couvrir la durée d'un refresh
 *   token, sans laisser un cookie de session qui peut sauter au moindre
 *   problème (fermeture d'onglet, restauration de session navigateur).
 *   La vraie source de vérité reste le backend qui révoque le token.
 * - `secure` en production HTTPS : empêche la fuite en clair.
 * - `sameSite: 'lax'` : nécessaire pour que le cookie suive les
 *   navigations classiques sans casser sur les redirections POST→GET.
 */
const isHttps =
    typeof window !== "undefined" && window.location.protocol === "https:";

const AUTH_COOKIE_OPTIONS: Cookies.CookieAttributes = {
    expires: 7,
    path: "/",
    sameSite: "lax",
    secure: isHttps,
};

const getRedirectParam = (): string | null => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("redirect");
};

const storeRedirectAfterLogin = (path: string | null): void => {
    if (typeof window === "undefined" || !path) return;
    if (path.startsWith("/") && !path.startsWith(`/${getLocale()}/login`) && !path.startsWith(`/${getLocale()}/session`)) {
        localStorage.setItem(REDIRECT_AFTER_LOGIN_KEY, path);
    }
};

const consumeRedirectAfterLogin = (): string | null => {
    if (typeof window === "undefined") return null;
    const value = localStorage.getItem(REDIRECT_AFTER_LOGIN_KEY);
    if (value) localStorage.removeItem(REDIRECT_AFTER_LOGIN_KEY);
    return value;
};

export const authProvider: AuthProvider = {
    login: async ({ email, password }: { email: string; password: string }) => {
        try {
            const response = await axios.post(`${USERS_SERVICE_URL}/auth/login`, {
                email,
                password,
            }, {
                headers: { "Content-Type": "application/json" },
            });

            if (response.data.data?.token) {
                const { token, refreshToken, user } = response.data.data;

                if (typeof window !== "undefined") {
                    localStorage.removeItem(SESSION_CONTEXT_STORAGE_KEY);
                }

                Cookies.set(TOKEN_KEY, token, AUTH_COOKIE_OPTIONS);
                if (refreshToken) {
                    Cookies.set(REFRESH_TOKEN_KEY, refreshToken, AUTH_COOKIE_OPTIONS);
                }
                Cookies.set(USER_KEY, JSON.stringify(user), AUTH_COOKIE_OPTIONS);

                // Mémorise la page d'origine pour y revenir après le flux /session
                storeRedirectAfterLogin(getRedirectParam());

                const userRoles = Array.isArray(user.roles)
                    ? user.roles
                          .map((r: { roleName?: string } | string) =>
                              typeof r === "string" ? r : (r as { roleName?: string })?.roleName,
                          )
                          .filter(Boolean) as string[]
                    : [];
                const nonUserRoles = Array.from(
                    new Set(userRoles.filter((role) => role !== UserRole.USER)),
                );
                const locale = getLocale();

                return {
                    success: true,
                    redirectTo: nonUserRoles.length > 0 ? `/${locale}/session` : `/${locale}/become`,
                };
            }

            return {
                success: false,
                error: { name: "LoginError", message: "Identifiants invalides" },
            };
        } catch (error: any) {
            let errorMessage = "Une erreur est survenue lors de la connexion";

            if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.response?.status === 404 || error.response?.status === 400) {
                errorMessage = "Identifiants invalides";
            } else if (error.response?.status === 401) {
                errorMessage = "Email non vérifié";
            }

            return {
                success: false,
                error: { name: "LoginError", message: errorMessage },
            };
        }
    },

    logout: async () => {
        Cookies.remove(TOKEN_KEY, { path: "/" });
        Cookies.remove(REFRESH_TOKEN_KEY, { path: "/" });
        Cookies.remove(USER_KEY, { path: "/" });

        if (typeof window !== "undefined") {
            localStorage.removeItem(SESSION_CONTEXT_STORAGE_KEY);
            localStorage.removeItem(REDIRECT_AFTER_LOGIN_KEY);
            localStorage.removeItem("selected-transporter-id");
            localStorage.removeItem("selected-relay-point-id");
        }

        return {
            success: true,
            redirectTo: `/${getLocale()}/login`,
        };
    },

    forgotPassword: async ({ email }: { email: string }) => {
        try {
            const response = await axios.post(
                `${USERS_SERVICE_URL}/auth/forget-password/email`,
                { email },
                { headers: { "Content-Type": "application/json" } },
            );

            if (response.data.statusCode === 200) {
                return {
                    success: true,
                    successNotification: {
                        message: response.data.message || "Code envoyé par email",
                        description: "Vérifiez votre boîte email pour le code de réinitialisation",
                    },
                };
            }

            return {
                success: false,
                error: {
                    name: "ForgotPasswordError",
                    message: response.data.message || "Erreur lors de l'envoi du code",
                },
            };
        } catch (error: any) {
            return {
                success: false,
                error: {
                    name: "ForgotPasswordError",
                    message: error.response?.data?.message || "Erreur lors de l'envoi du code",
                },
            };
        }
    },

    updatePassword: async ({ newPassword, token }: { newPassword: string; token?: string }) => {
        if (typeof window === "undefined") {
            return {
                success: false,
                error: {
                    name: "UpdatePasswordError",
                    message: "Cette opération doit être effectuée côté client",
                },
            };
        }

        const resetToken = token || localStorage.getItem("resetToken");

        if (!resetToken) {
            return {
                success: false,
                error: {
                    name: "UpdatePasswordError",
                    message: "Token de réinitialisation manquant. Veuillez recommencer le processus.",
                },
            };
        }

        try {
            const response = await axios.post(
                `${USERS_SERVICE_URL}/auth/forget-password/reset`,
                { newPassword },
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${resetToken}`,
                    },
                },
            );

            if (response.data.statusCode === 200) {
                localStorage.removeItem("resetToken");

                return {
                    success: true,
                    redirectTo: `/${getLocale()}/login`,
                    successNotification: {
                        message: response.data.message || "Mot de passe réinitialisé",
                        description: "Vous pouvez maintenant vous connecter avec votre nouveau mot de passe",
                    },
                };
            }

            return {
                success: false,
                error: {
                    name: "UpdatePasswordError",
                    message: response.data.message || "Erreur lors de la réinitialisation",
                },
            };
        } catch (error: any) {
            return {
                success: false,
                error: {
                    name: "UpdatePasswordError",
                    message: error.response?.data?.message || "Erreur lors de la réinitialisation",
                },
            };
        }
    },

    check: async () => {
        const token = Cookies.get(TOKEN_KEY);

        if (token) {
            return { authenticated: true };
        }

        const locale = getLocale();
        const currentPath =
            typeof window !== "undefined" ? window.location.pathname + window.location.search : "";
        const loginUrl =
            currentPath && !currentPath.includes(`/${locale}/login`)
                ? `/${locale}/login?redirect=${encodeURIComponent(currentPath)}`
                : `/${locale}/login`;

        return {
            authenticated: false,
            redirectTo: loginUrl,
            error: {
                name: "AuthenticationError",
                message: "Veuillez vous connecter pour accéder à cette page",
            },
        };
    },

    getPermissions: async () => {
        const user = Cookies.get(USER_KEY);
        if (user) {
            return (JSON.parse(user) as User).roles;
        }
        return null;
    },

    getIdentity: async () => {
        const user = Cookies.get(USER_KEY);
        if (user) {
            return JSON.parse(user) as User;
        }
        return null;
    },

    onError: async (error) => {
        const status = error?.response?.status;

        if (status === 401) {
            Cookies.remove(TOKEN_KEY, { path: "/" });
            Cookies.remove(REFRESH_TOKEN_KEY, { path: "/" });
            Cookies.remove(USER_KEY, { path: "/" });

            const locale = getLocale();
            const currentPath =
                typeof window !== "undefined"
                    ? window.location.pathname + window.location.search
                    : "";
            const loginUrl =
                currentPath && !currentPath.includes(`/${locale}/login`)
                    ? `/${locale}/login?redirect=${encodeURIComponent(currentPath)}`
                    : `/${locale}/login`;

            return {
                error: {
                    name: "AuthenticationError",
                    message: "Votre session a expiré",
                },
                logout: true,
                redirectTo: loginUrl,
            };
        }

        return { error };
    },

    /** Exposé pour être utilisé par la page /session après le choix de rôle. */
    // @ts-ignore – propriété custom, non dans le type AuthProvider
    consumeRedirectAfterLogin,
};
