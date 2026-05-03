"use client";

import axios from "axios";
import Cookies from "js-cookie";
import { SESSION_CONTEXT_STORAGE_KEY } from "@/stores/session-context.store";
import { TOKEN_KEY, REFRESH_TOKEN_KEY, USERS_SERVICE_URL } from "@/config/services";

type RefreshSessionResponse = {
  data?: {
    token?: string;
    refreshToken?: string;
    user?: unknown;
  };
};

// Mêmes options que les cookies posés au login, sinon
// `Cookies.set` créerait un cookie "concurrent" sur un autre path
// au lieu de remplacer l'existant, et l'access token suivant
// ne serait jamais lu par axiosInstance.
const isHttps =
  typeof window !== "undefined" && window.location.protocol === "https:";

const AUTH_COOKIE_OPTIONS: Cookies.CookieAttributes = {
  expires: 7,
  path: "/",
  sameSite: "lax",
  secure: isHttps,
};

export async function refreshAuthSession(): Promise<void> {
  const refreshToken = Cookies.get(REFRESH_TOKEN_KEY);

  if (!refreshToken) {
    throw new Error("Aucun refresh token disponible");
  }

  const response = await axios.post<RefreshSessionResponse>(
    `${USERS_SERVICE_URL}/auth/refresh-session`,
    { refreshToken },
    {
      headers: { "Content-Type": "application/json" },
    },
  );

  const nextToken = response.data?.data?.token;
  const nextRefreshToken = response.data?.data?.refreshToken;

  if (!nextToken) {
    throw new Error("Impossible d'actualiser la session");
  }

  Cookies.set(TOKEN_KEY, nextToken, AUTH_COOKIE_OPTIONS);
  if (nextRefreshToken) {
    Cookies.set(REFRESH_TOKEN_KEY, nextRefreshToken, AUTH_COOKIE_OPTIONS);
  }

  if (typeof window !== "undefined") {
    localStorage.removeItem(SESSION_CONTEXT_STORAGE_KEY);
  }
}
