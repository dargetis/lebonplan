// Configuration centralisée des URLs des microservices

/**
 * Proxy same-origin (next dev / standalone) : évite le préflight CORS
 * lorsque tu appelles l’API prod depuis http://localhost:3007.
 * Active avec NEXT_PUBLIC_USE_API_PROXY=true — voir .env.example.
 */
const USE_API_PROXY =
    typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_USE_API_PROXY === "true";

/**
 * Préfixe d’URL publique (ex. « v1 » → …/v1/users-service/…).
 * Sur api.lebonplan.cm, chaque service Kamal est sous /v1/<nom-service>.
 * Si omis explicitement (variable définie mais vide), on n’ajoute pas de segment
 * (passerelle locale ou test).
 */
const rawPrefix = process.env.NEXT_PUBLIC_API_URL_PREFIX;
const API_URL_PREFIX =
    rawPrefix === undefined ? "v1" : rawPrefix.replace(/^\/+|\/+$/g, "");

/**
 * Erreur fréquente : api.lebonplan.com au lieu de .cm (mauvais hôte → clés JWT
 * / routes incohérentes → 401 en cascade). On corrige automatiquement.
 */
function normalizeApiHost(url: string): string {
    let u = url.replace(/\/+$/, "");
    if (/api\.lebonplan\.com/i.test(u)) {
        if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
            // eslint-disable-next-line no-console
            console.warn(
                "[admin-app] NEXT_PUBLIC_API_BASE_URL : api.lebonplan.com corrigé en api.lebonplan.cm",
            );
        }
        u = u.replace(/api\.lebonplan\.com/gi, "api.lebonplan.cm");
    }
    return u;
}

const API_BASE_PUBLIC = normalizeApiHost(
    process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.lebonplan.cm",
);

const API_BASE_URL = USE_API_PROXY ? "/api/backend" : API_BASE_PUBLIC;

const buildServiceUrl = (serviceName: string): string => {
    const normalizedServiceName = serviceName.replace(/^\/+|\/+$/g, "");
    const prefixPart = API_URL_PREFIX.length > 0 ? `/${API_URL_PREFIX}` : "";
    return `${API_BASE_URL}${prefixPart}/${normalizedServiceName}`;
};

if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
    if (API_BASE_PUBLIC.includes("lebonplan.com") && !API_BASE_PUBLIC.includes("lebonplan.cm")) {
        // eslint-disable-next-line no-console
        console.error(
            "[admin-app] URL API invalide : utilisez https://api.lebonplan.cm (domaine .cm, pas .com).",
        );
    }
    if (!USE_API_PROXY && API_BASE_PUBLIC.includes("api.lebonplan.cm") && API_URL_PREFIX.length === 0) {
        // eslint-disable-next-line no-console
        console.error(
            "[admin-app] NEXT_PUBLIC_API_URL_PREFIX est vide alors que l’API prod attend /v1/... — les requêtes tombent sur nginx (souvent 405 sur OPTIONS). Ajoutez NEXT_PUBLIC_API_URL_PREFIX=v1 ou activez NEXT_PUBLIC_USE_API_PROXY=true.",
        );
    }
}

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

export const SERVICES = {
    USERS: USERS_SERVICE_URL,
    LOGISTICS: LOGISTICS_SERVICE_URL,
    ANNOUNCEMENTS: ANNOUNCEMENTS_SERVICE_URL,
    ESCROW_SALES: ESCROW_SALES_SERVICE_URL,
    PAYMENTS: PAYMENTS_SERVICE_URL,
    NOTIFICATIONS: NOTIFICATIONS_SERVICE_URL,
};
