// src/components/layout/main-layout.tsx
import React, { ReactNode } from 'react';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { Translation } from '@/utils/i18n/config.type';

interface MainLayoutProps {
    children: ReactNode;
    translations: Translation;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children, translations }) => {
    return (
        <div className="flex h-screen bg-gray-100">
            <Sidebar translations={translations} />

            <div className="flex flex-col flex-1 overflow-hidden mx-2">
                <Header translations={translations} />

                <main className="flex-1 p-4 overflow-y-auto">
                    {children}
                </main>
            </div>
        </div>
    );
};