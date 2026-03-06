// Version à copier
// src/components/layout/main-layout.tsx
import React, { ReactNode } from 'react';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { Translation } from '@/utils/i18n/config.type';

interface MainLayoutProps {
    children: ReactNode;
    translations: Translation;
    contentClassName?: string;
    contentWrapperClassName?: string;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
    children,
    translations,
    contentClassName,
    contentWrapperClassName,
}) => {
    return (
        <div className="flex h-screen overflow-hidden bg-base-200">
            {/* Sidebar fixe */}
            <div className="sticky top-0 flex-shrink-0 h-screen">
                <Sidebar translations={translations} />
            </div>

            {/* Zone de contenu principal */}
            <div className={`flex flex-col flex-1 overflow-hidden ${contentWrapperClassName ?? 'mx-2'}`}>
                {/* Header fixe */}
                <div className="sticky top-0 z-10">
                    <Header translations={translations} />
                </div>

                {/* Contenu principal défilant */}
                <main
                    className={`flex-1 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 ${contentClassName ?? 'p-4'}`}
                >
                    {children}
                </main>
            </div>
        </div>
    );
};
