// Version à copier
// src/app/page.tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";

export default function HomePage() {
    const router = useRouter();

    useEffect(() => {
        // Récupérer la locale depuis les cookies ou utiliser 'fr' par défaut
        const locale = Cookies.get("APP_LOCALE") || 'fr';
        // Redirection vers la page d'accueil avec la locale
        router.push(`/${locale}/login`);
    }, [router]);

    return null;
}