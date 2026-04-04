"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGetIdentity } from "@refinedev/core";

export default function NotFound() {
  const pathname = usePathname();
  const locale = pathname?.split("/")[1] || "fr";
  const { data: identity } = useGetIdentity();
  const homePath = identity ? `/${locale}/dashboard` : `/${locale}/login`;

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 px-4">
      <div className="w-full max-w-xl rounded-3xl border border-base-300 bg-base-100 p-8 shadow-sm">
        <div className="mb-6">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">404</p>
          <h1 className="mt-3 text-3xl font-bold text-base-content">Page introuvable</h1>
          <p className="mt-3 text-base leading-7 text-base-content/70">
            Le lien demandé n’existe pas ou n’est plus disponible dans cette version de l’application.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={homePath} className="btn btn-primary">
            {identity ? "Retour à l’accueil" : "Aller à la connexion"}
          </Link>
          <button type="button" className="btn btn-ghost" onClick={() => window.history.back()}>
            Revenir en arrière
          </button>
        </div>
      </div>
    </main>
  );
}
