// Configuration centralisée des URLs des microservices

export const USERS_SERVICE_URL = process.env.NEXT_PUBLIC_USERS_SERVICE_URL || "http://localhost:3001";
export const LOGISTICS_SERVICE_URL = process.env.NEXT_PUBLIC_LOGISTICS_SERVICE_URL || "http://localhost:3005";
export const ANNOUNCEMENTS_SERVICE_URL = process.env.NEXT_PUBLIC_ANNOUNCEMENTS_SERVICE_URL || "http://localhost:3003";
export const ESCROW_SALES_SERVICE_URL = process.env.NEXT_PUBLIC_ESCROW_SALES_SERVICE_URL || "http://localhost:3004";
export const PAYMENTS_SERVICE_URL = process.env.NEXT_PUBLIC_PAYMENTS_SERVICE_URL || "http://localhost:3006";
export const NOTIFICATIONS_SERVICE_URL = process.env.NEXT_PUBLIC_NOTIFICATIONS_SERVICE_URL || "http://localhost:3002";

export const TOKEN_KEY = "auth-token";
export const USER_KEY = "auth-user";

/** Contexte de session (choix au login) — nettoyés au logout. Voir SPEC-MULTI-PROFILS-ET-FLUX-DEVENIR.md */
export const CURRENT_ROLE_KEY = "auth-current-role";
export const CURRENT_RELAY_POINT_ID_KEY = "auth-current-relay-point-id";
export const CURRENT_TRANSPORTER_ID_KEY = "auth-current-transporter-id";

// Clé API Google Maps pour le sélecteur d'adresse
export const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "AIzaSyC9hLYnRbiSIR-Rll4XT8UDz7qXkbxakGk";

// Export groupé pour faciliter l'utilisation
export const SERVICES = {
    USERS: USERS_SERVICE_URL,
    LOGISTICS: LOGISTICS_SERVICE_URL,
    ANNOUNCEMENTS: ANNOUNCEMENTS_SERVICE_URL,
    ESCROW_SALES: ESCROW_SALES_SERVICE_URL,
    PAYMENTS: PAYMENTS_SERVICE_URL,
    NOTIFICATIONS: NOTIFICATIONS_SERVICE_URL,
};