// Version à copier
// src/app/providers.tsx
"use client";

import React, { Suspense } from "react";
import { Refine } from "@refinedev/core";
import { RefineKbar, RefineKbarProvider } from "@refinedev/kbar";
import routerProvider from "@refinedev/nextjs-router/app";
import { authProvider } from "@/providers/auth-provider";
import { dataProvider } from "@/providers/data-provider";
import { DevtoolsProvider } from "@refinedev/devtools";

interface ProvidersProps {
    children: React.ReactNode;
}

export const Providers: React.FC<ProvidersProps> = ({ children }) => {
    return (

        <Suspense>
            <RefineKbarProvider>
                <DevtoolsProvider>
                    <Refine
                        routerProvider={routerProvider}
                        authProvider={authProvider}
                        dataProvider={dataProvider}
                        resources={[
                            {
                                name: "dashboard",
                                list: "/dashboard",
                            },
                            {
                                name: "users",
                                list: "/users",
                            },
                            {
                                name: "announcements",
                                list: "/announcements",
                            },
                            {
                                name: "transporters",
                                list: "/transporters",
                            },
                            {
                                name: "deliveries",
                                list: "/deliveries",
                            },
                            {
                                name: "ads",
                                list: "/ads",
                            },
                            {
                                name: "transactions",
                                list: "/transactions",
                            },
                            {
                                name: "payments",
                                list: "/payments",
                            },
                            {
                                name: "depots",
                                list: "/depots",
                            },
                        ]}
                        options={{
                            syncWithLocation: true,
                            warnWhenUnsavedChanges: true,
                            useNewQueryKeys: true,
                            projectId: "YZCloo-1zPaoJ-dVFSv2",
                        }}
                    >
                        {children}
                        <RefineKbar />
                    </Refine>
                </DevtoolsProvider>

            </RefineKbarProvider>
        </Suspense>
    );
};