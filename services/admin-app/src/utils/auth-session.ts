"use client";

import Cookies from "js-cookie";
import { REFRESH_TOKEN_KEY, TOKEN_KEY, USER_KEY } from "@/config/services";

type PersistedSession = {
    token: string;
    refreshToken?: string | null;
    user?: unknown;
};

const AUTH_COOKIE_NAMES = [TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY] as const;
const LEGACY_COOKIE_PATHS = [
    "/",
    "/fr",
    "/en",
    "/fr/login",
    "/en/login",
    "/fr/session",
    "/en/session",
] as const;

function isSecureContext(): boolean {
    return typeof window !== "undefined" && window.location.protocol === "https:";
}

export function getAuthCookieOptions(): Cookies.CookieAttributes {
    return {
        expires: 7,
        path: "/",
        sameSite: "lax",
        secure: isSecureContext(),
    };
}

function removeCookieWithVariants(name: string, path: string): void {
    Cookies.remove(name, { path });
    Cookies.remove(name, { ...getAuthCookieOptions(), path });
}

function readPersistedUser(): unknown | undefined {
    const rawUser = Cookies.get(USER_KEY);

    if (!rawUser) {
        return undefined;
    }

    try {
        return JSON.parse(rawUser);
    } catch {
        return undefined;
    }
}

export function clearPersistedAuthSession(): void {
    for (const path of LEGACY_COOKIE_PATHS) {
        for (const cookieName of AUTH_COOKIE_NAMES) {
            removeCookieWithVariants(cookieName, path);
        }
    }
}

export function persistAuthSession({
    token,
    refreshToken,
    user,
}: PersistedSession): void {
    const nextUser = user === undefined ? readPersistedUser() : user;

    clearPersistedAuthSession();

    const options = getAuthCookieOptions();

    Cookies.set(TOKEN_KEY, token, options);
    if (refreshToken) {
        Cookies.set(REFRESH_TOKEN_KEY, refreshToken, options);
    }
    if (nextUser !== undefined) {
        Cookies.set(USER_KEY, JSON.stringify(nextUser), options);
    }
}

export function getAccessToken(): string | undefined {
    return Cookies.get(TOKEN_KEY);
}

export function getRefreshToken(): string | undefined {
    return Cookies.get(REFRESH_TOKEN_KEY);
}
