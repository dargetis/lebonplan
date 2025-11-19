// Version à copier
// src/app/[locale]/layout.tsx
import React from "react";
import { Providers } from "../providers";
import { locales } from "@/utils/i18n/config.type";
import Cookies from "js-cookie";

interface LocaleLayoutProps {
    children: React.ReactNode;
    params: Promise<{
        locale: string;
    }>;
}

export function generateStaticParams() {
    return locales.map((locale) => ({ locale }));
}

const LocaleLayout: React.FC<LocaleLayoutProps> = async props => {
    const params = await props.params;

    const {
        locale
    } = params;

    const {
        children
    } = props;

    return <Providers>{children}</Providers>;
};

export default LocaleLayout;