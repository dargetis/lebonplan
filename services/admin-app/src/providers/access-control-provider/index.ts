// src/providers/access-control-provider/index.ts
import { AccessControlProvider } from "@refinedev/core";
import Cookies from "js-cookie";
import { USER_KEY } from "@/config/services";
import type { Role, User } from "@/models";
import { UserRole } from "@/models";

/**
 * Récupère l'utilisateur connecté depuis les cookies
 */
const getUserFromCookies = (): User | null => {
    try {
        const userStr = Cookies.get(USER_KEY);
        if (!userStr) return null;
        return JSON.parse(userStr);
    } catch {
        return null;
    }
};

/**
 * Vérifie si l'utilisateur a un rôle spécifique.
 *
 * IMPORTANT : le backend (users-service /auth/login) retourne `roles` comme
 * un tableau de **strings** (ex: ['admin']), alors que le typage front `User`
 * déclare `roles: Role[]` avec `Role = { roleName }`. Pour rester robuste
 * indépendamment de la forme stockée dans le cookie USER_KEY, on accepte
 * les deux formes ici.
 */
const hasRole = (user: User | null, roleName: string): boolean => {
    if (!user || !Array.isArray(user.roles)) return false;
    return (user.roles as Array<Role | string>).some((role) =>
        typeof role === "string" ? role === roleName : role?.roleName === roleName,
    );
};

/**
 * Fournisseur de contrôle d'accès pour Refine
 * Gère les permissions basées sur les rôles (RBAC)
 */
export const accessControlProvider: AccessControlProvider = {
    can: async ({ resource, action, params }) => {
        const user = getUserFromCookies();

        // Si pas d'utilisateur connecté, refuser l'accès
        if (!user) {
            return { can: false, reason: "Non authentifié" };
        }

        // === AGENCIES ===
        if (resource === "agencies") {
            // Admin peut tout faire sur les agences (CRUD global)
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            // Agency owner peut lister/voir/créer sa propre agence
            if (hasRole(user, UserRole.AGENCY_OWNER)) {
                if (["list", "show", "create"].includes(action)) {
                    return { can: true };
                }
            }
            return { can: false, reason: "Accès non autorisé" };
        }

        // === AGENCY TRANSPORTERS & RELAY POINTS ===
        // Les routes /agencies/:id/transporters et /agencies/:id/relay-points
        // sont déjà sécurisées côté backend avec vérification ownership
        if (resource === "agencies/transporters" || resource === "agencies/relay-points") {
            if (hasRole(user, UserRole.AGENCY_OWNER)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux propriétaires d'agence" };
        }

        if (resource === "pricing") {
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux administrateurs" };
        }

        if (resource === "pricing-v2") {
            if (hasRole(user, UserRole.AGENCY_OWNER)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux propriétaires d'agence" };
        }

        // === TRANSPORTERS (CRUD admin global) ===
        if (resource === "transporters") {
            // Seul admin peut gérer les transporteurs globalement
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux administrateurs" };
        }

        // === RELAY POINTS (CRUD admin global) ===
        if (resource === "relay-points") {
            // Seul admin peut gérer les points relais globalement
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux administrateurs" };
        }

        // === DELIVERIES ===
        if (resource === "deliveries") {
            // Admin peut voir toutes les livraisons
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            // Transporter peut voir ses livraisons
            if (hasRole(user, UserRole.TRANSPORTER)) {
                if (["list", "show"].includes(action)) {
                    return { can: true };
                }
            }
            // Relay point representative peut voir les colis de son point relais
            if (hasRole(user, UserRole.RELAY_POINT_REPRESENTATIVE)) {
                if (["list", "show"].includes(action)) {
                    return { can: true };
                }
            }
            return { can: false, reason: "Accès non autorisé" };
        }

        // === PACKAGES (Colis) ===
        if (resource === "packages") {
            // Admin peut voir tous les colis
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            // Transporter peut voir ses colis
            if (hasRole(user, UserRole.TRANSPORTER)) {
                if (["list", "show"].includes(action)) {
                    return { can: true };
                }
            }
            // Relay point representative peut voir les colis de son point relais
            if (hasRole(user, UserRole.RELAY_POINT_REPRESENTATIVE)) {
                if (["list", "show"].includes(action)) {
                    return { can: true };
                }
            }
            return { can: false, reason: "Accès non autorisé" };
        }

        // === USERS ===
        if (resource === "users") {
            // Seul admin peut gérer les utilisateurs
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux administrateurs" };
        }

        // === ROLES ===
        if (resource === "roles") {
            // Seul admin peut gérer les rôles
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux administrateurs" };
        }

        // === DASHBOARD ===
        if (resource === "dashboard") {
            // Seul admin peut voir le dashboard
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux administrateurs" };
        }

        // === SETTINGS (Configurations système) ===
        if (resource === "settings") {
            // Admin peut gérer tous les settings (logistique, paiements, etc.)
            // Settings = JSON de configuration, non destructif
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux administrateurs" };
        }

        // === ANNOUNCEMENTS ===
        if (resource === "announcements") {
            // Seul admin peut gérer les annonces
            if (hasRole(user, UserRole.ADMIN)) {
                return { can: true };
            }
            return { can: false, reason: "Accès réservé aux administrateurs" };
        }

        // Par défaut, refuser l'accès
        return {
            can: false,
            reason: "Accès non autorisé",
        };
    },
};
