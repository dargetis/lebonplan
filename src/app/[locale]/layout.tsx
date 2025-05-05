// Version à copier
// src/app/[locale]/layout.tsx
import React from "react";
import { Providers } from "../providers";
import { locales } from "@/utils/i18n/config.type";
import Cookies from "js-cookie";

interface LocaleLayoutProps {
    children: React.ReactNode;
    params: {
        locale: string;
    };
}

export function generateStaticParams() {
    return locales.map((locale) => ({ locale }));
}

const LocaleLayout: React.FC<LocaleLayoutProps> = ({
    children,
    params: { locale },
}) => {
    return <Providers>{children}</Providers>;
};

export default LocaleLayout;