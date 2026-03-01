import { Metadata } from "next";
import React from "react";
import { Inter } from "next/font/google";
import { Agentation } from "agentation";

import "@styles/global.css";
import { Providers } from "./providers";

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "LeBonPlan Admin",
  description: "Panel d'administration pour LeBonPlan",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" data-theme="lebonplan-light">
      <body className={inter.className}>
        <Providers>
          {children}
          {process.env.NODE_ENV === "development" && <Agentation />}
        </Providers>
      </body>
    </html>
  );
}
