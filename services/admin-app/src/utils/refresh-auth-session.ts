"use client";

import axios from "axios";
import { USERS_SERVICE_URL } from "@/config/services";
import {
  getRefreshToken,
  persistAuthSession,
} from "./auth-session";

type RefreshSessionResponse = {
  data?: {
    token?: string;
    refreshToken?: string;
    user?: unknown;
  };
};

/**
 * Un seul refresh à la fois : Veridot révoque l’ancien refresh dès qu’un
 * `refresh` réussit. Deux appels parallèles avec le même refresh → erreur
 * « réutilisation » / 401 et boucle de déconnexion visible dès le dashboard.
 */
let refreshInFlight: Promise<void> | null = null;

export async function refreshAuthSession(): Promise<void> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken();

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

    persistAuthSession({ token: nextToken, refreshToken: nextRefreshToken });
  })();

  try {
    await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}
