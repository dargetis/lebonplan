// Configuration centralisée des URLs des microservices

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.lebonplan.cm").replace(/\/+$/, "");
const API_URL_PREFIX = (process.env.NEXT_PUBLIC_API_URL_PREFIX || "").replace(/^\/+|\/+$/g, "");

const buildServiceUrl = (serviceName: string): string => {
    const normalizedServiceName = serviceName.replace(/^\/+|\/+$/g, "");
    const prefixPart = API_URL_PREFIX.length > 0 ? `/${API_URL_PREFIX}` : "";
    return `${API_BASE_URL}${prefixPart}/${normalizedServiceName}`;
};

export const USERS_SERVICE_URL = buildServiceUrl("users-service");
export const LOGISTICS_SERVICE_URL = buildServiceUrl("logistics-service");
export const ANNOUNCEMENTS_SERVICE_URL = buildServiceUrl("announcements-service");
export const ESCROW_SALES_SERVICE_URL = buildServiceUrl("escrow-sales-service");
export const PAYMENTS_SERVICE_URL = buildServiceUrl("payments-service");
export const NOTIFICATIONS_SERVICE_URL = buildServiceUrl("notifications-service");

export const TOKEN_KEY = "auth-token";
export const REFRESH_TOKEN_KEY = "auth-refresh-token";
export const USER_KEY = "auth-user";
/** URL à restaurer après le flux login → session. Stocké en localStorage. */
export const REDIRECT_AFTER_LOGIN_KEY = "auth-redirect-after-login";

/** Contexte de session (choix au login) — nettoyés au logout. Voir SPEC-MULTI-PROFILS-ET-FLUX-DEVENIR.md */
export const CURRENT_ROLE_KEY = "auth-current-role";
export const CURRENT_AGENCY_ID_KEY = "auth-current-agency-id";
export const CURRENT_RELAY_POINT_ID_KEY = "auth-current-relay-point-id";
export const CURRENT_TRANSPORTER_ID_KEY = "auth-current-transporter-id";

export const GOOGLE_PROXY_BASE_URL = `${LOGISTICS_SERVICE_URL}/google`;

// Export groupé pour faciliter l'utilisation
export const SERVICES = {
    USERS: USERS_SERVICE_URL,
    LOGISTICS: LOGISTICS_SERVICE_URL,
    ANNOUNCEMENTS: ANNOUNCEMENTS_SERVICE_URL,
    ESCROW_SALES: ESCROW_SALES_SERVICE_URL,
    PAYMENTS: PAYMENTS_SERVICE_URL,
    NOTIFICATIONS: NOTIFICATIONS_SERVICE_URL,
};

