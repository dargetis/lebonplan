"use client";

import axios from "axios";
import Cookies from "js-cookie";
import { SESSION_CONTEXT_STORAGE_KEY } from "@/stores/session-context.store";
import { TOKEN_KEY, USER_KEY, USERS_SERVICE_URL } from "@/config/services";

type RefreshSessionResponse = {
  data?: {
    token?: string;
    user?: unknown;
  };
};

export async function refreshAuthSession(): Promise<void> {
  const token = Cookies.get(TOKEN_KEY);

  if (!token) {
    return;
  }

  const response = await axios.post<RefreshSessionResponse>(
    `${USERS_SERVICE_URL}/auth/refresh-session`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const nextToken = response.data?.data?.token;
  const nextUser = response.data?.data?.user;

  if (!nextToken || !nextUser) {
    throw new Error("Impossible d'actualiser la session");
  }

  Cookies.set(TOKEN_KEY, nextToken);
  Cookies.set(USER_KEY, JSON.stringify(nextUser));

  if (typeof window !== "undefined") {
    localStorage.removeItem(SESSION_CONTEXT_STORAGE_KEY);
  }
}
