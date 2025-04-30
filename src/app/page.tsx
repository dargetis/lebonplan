// Version à copier
// src/app/page.tsx
import { redirect } from "next/navigation";
import { defaultLocale } from "@/utils/i18n/config.type";

export default function HomePage() {
    // Redirection vers la page d'accueil avec la locale par défaut
    redirect(`/${defaultLocale}/login`);

}