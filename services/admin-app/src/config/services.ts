// Configuration centralisée des URLs des microservices

export const USERS_SERVICE_URL = process.env.NEXT_PUBLIC_USERS_SERVICE_URL || "http://localhost:3001";
export const LOGISTICS_SERVICE_URL = process.env.NEXT_PUBLIC_LOGISTICS_SERVICE_URL || "http://localhost:3005";
export const ANNOUNCEMENTS_SERVICE_URL = process.env.NEXT_PUBLIC_ANNOUNCEMENTS_SERVICE_URL || "http://localhost:3003";

export const TOKEN_KEY = "auth-token";
export const USER_KEY = "auth-user";

// Export groupé pour faciliter l'utilisation
export const SERVICES = {
    USERS: USERS_SERVICE_URL,
    LOGISTICS: LOGISTICS_SERVICE_URL,
    ANNOUNCEMENTS: ANNOUNCEMENTS_SERVICE_URL,
};