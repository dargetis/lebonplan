"use client";

import axios from "axios";
import Cookies from "js-cookie";
import { SESSION_CONTEXT_STORAGE_KEY } from "@/stores/session-context.store";
import { TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY, USERS_SERVICE_URL } from "@/config/services";

type RefreshSessionResponse = {
  data?: {
    token?: string;
    refreshToken?: string;
    user?: unknown;
  };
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

  Cookies.set(TOKEN_KEY, nextToken);
  if (nextRefreshToken) {
    Cookies.set(REFRESH_TOKEN_KEY, nextRefreshToken);
  }

  if (typeof window !== "undefined") {
    localStorage.removeItem(SESSION_CONTEXT_STORAGE_KEY);
  }
}
