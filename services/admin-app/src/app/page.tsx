// src/app/page.tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import { TOKEN_KEY } from "@/config/services";

/**
 * Page racine `/` :
 *
 * - Si l'utilisateur est déjà connecté (cookie d'access token présent),
 *   on le redirige vers son dashboard plutôt que vers /login. Sinon il
 *   suffit d'un simple `router.push('/')` (clic sur logo, navigation
 *   Refine, etc.) pour casser sa session perçue.
 * - Sinon, redirection classique vers la page de login.
 */
export default function HomePage() {
    const router = useRouter();

    useEffect(() => {
        const locale = Cookies.get("APP_LOCALE") || "fr";
        const isAuthenticated = Boolean(Cookies.get(TOKEN_KEY));

        if (isAuthenticated) {
            router.replace(`/${locale}/dashboard`);
            return;
        }

        router.replace(`/${locale}/login`);
    }, [router]);

    return null;
}
