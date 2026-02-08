// src/app/[locale]/layout.tsx
// Providers (Refine, Devtools, etc.) est déjà dans app/layout.tsx — ne pas envelopper une 2e fois.
import React from "react";
import { locales } from "@/utils/i18n/config.type";

interface LocaleLayoutProps {
    children: React.ReactNode;
    params: Promise<{
        locale: string;
    }>;
}

export function generateStaticParams() {
    return locales.map((locale) => ({ locale }));
}

const LocaleLayout: React.FC<LocaleLayoutProps> = async (props) => {
    const { children } = props;
    return <>{children}</>;
};

export default LocaleLayout;