"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Building2, ChevronRight, MapPin, Truck } from "lucide-react";
import { MainLayout } from "@/components/layout/main-layout";
import { translations } from "@/utils/i18n";

const OPTIONS = [
  {
    key: "transporter",
    title: "Devenir transporteur",
    description: "Créer votre profil, déposer vos pièces et attendre l’activation avant d’opérer.",
    href: "become-transporter",
    icon: Truck,
    accent: "from-amber-400/30 via-orange-400/20 to-transparent",
  },
  {
    key: "relay",
    title: "Devenir point relais",
    description: "Déclarez votre commerce, téléversez vos preuves et signez votre contrat dédié.",
    href: "become-relay-point",
    icon: MapPin,
    accent: "from-emerald-400/30 via-teal-400/20 to-transparent",
  },
  {
    key: "agency",
    title: "Devenir agence",
    description: "Ouvrez votre espace agence puis attendez le passage admin vers l’état B2B exempt.",
    href: "become-agency",
    icon: Building2,
    accent: "from-sky-400/30 via-cyan-400/20 to-transparent",
  },
] as const;

export default function BecomeHubPage() {
  const { locale = "fr" } = useParams();
  const t = translations[locale as "fr" | "en"];

  return (
    <MainLayout translations={t}>
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
        <section className="overflow-hidden rounded-[2rem] border border-base-300 bg-base-100 shadow-sm">
          <div className="grid gap-8 px-6 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:px-10 lg:py-10">
            <div className="space-y-5">
              <div className="inline-flex items-center rounded-full border border-base-300 bg-base-200 px-3 py-1 text-xs uppercase tracking-[0.28em] text-base-content/60">
                Accès acteur
              </div>
              <div className="space-y-3">
                <h1 className="max-w-3xl text-4xl font-semibold leading-tight text-base-content">
                  Choisissez le parcours métier que vous voulez ouvrir dans l’application.
                </h1>
                <p className="max-w-2xl text-sm leading-7 text-base-content/70">
                  Le rôle est attribué automatiquement dès la demande. En revanche, aucun acteur non vérifié n’entre
                  dans les flux métier tant que son dossier reste en attente.
                </p>
              </div>
            </div>
            <div className="grid gap-4 rounded-[1.75rem] border border-base-300 bg-base-200/50 p-5">
              <div className="rounded-2xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content/75">
                1. Créez votre profil acteur.
              </div>
              <div className="rounded-2xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content/75">
                2. Téléchargez le modèle de contrat correspondant.
              </div>
              <div className="rounded-2xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content/75">
                3. Uploadez les pièces KYC et la version signée.
              </div>
              <div className="rounded-2xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content/75">
                4. Attendez la validation admin ou le rattachement agence.
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-3">
          {OPTIONS.map((option) => {
            const Icon = option.icon;

            return (
              <Link
                key={option.key}
                href={`/${locale}/${option.href}`}
                className="group relative overflow-hidden rounded-[1.75rem] border border-base-300 bg-base-100 p-6 shadow-sm transition-transform hover:-translate-y-1"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${option.accent}`} />
                <div className="relative flex h-full flex-col gap-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-base-300 bg-base-100">
                      <Icon size={22} className="text-base-content" />
                    </div>
                    <ChevronRight
                      size={18}
                      className="text-base-content/45 transition-transform group-hover:translate-x-1"
                    />
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-2xl font-semibold text-base-content">{option.title}</h2>
                    <p className="text-sm leading-7 text-base-content/70">{option.description}</p>
                  </div>
                  <div className="mt-auto text-sm font-medium text-base-content/80">Commencer ce parcours</div>
                </div>
              </Link>
            );
          })}
        </section>
      </div>
    </MainLayout>
  );
}
