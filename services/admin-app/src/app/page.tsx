// Version à copier
// src/app/page.tsx
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default function HomePage() {
    // Récupérer la locale depuis les cookies ou utiliser 'fr' par défaut
    const cookieStore = cookies();
    const locale = cookieStore.get("APP_LOCALE")?.value || 'fr';

    // Redirection vers la page d'accueil avec la locale
    redirect(`/${locale}/login`);
}