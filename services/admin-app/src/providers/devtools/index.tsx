"use client";

import {
  DevtoolsPanel,
  DevtoolsProvider as DevtoolsProviderBase,
} from "@refinedev/devtools";
import React from "react";

/**
 * Refine Devtools ouvre un tunnel vers un serveur local (défaut : port 5001).
 * Ce n’est PAS l’API LeBonPlan : si le serveur devtools n’est pas démarré,
 * le navigateur enchaîne des appels `/api/me`, `/api/refresh-session`, etc.
 * vers localhost:5001 → échecs « token manquant / expiré » et bruit total dans l’onglet Network.
 *
 * Activation explicite uniquement :
 *   NEXT_PUBLIC_REFINE_DEVTOOLS_ENABLED=true
 * Puis lancer le serveur devtools Refine (voir doc @refinedev/devtools), typiquement sur le même port.
 */
const DEFAULT_DEVTOOLS_PORT = "5001";

export const DevtoolsProvider = (props: React.PropsWithChildren) => {
  const enabled =
    typeof process !== "undefined" &&
    process.env.NEXT_PUBLIC_REFINE_DEVTOOLS_ENABLED === "true";

  if (!enabled) {
    return <>{props.children}</>;
  }

  const port =
    process.env.NEXT_PUBLIC_REFINE_DEVTOOLS_PORT !== undefined
      ? process.env.NEXT_PUBLIC_REFINE_DEVTOOLS_PORT
      : DEFAULT_DEVTOOLS_PORT;
  const url: [string, string] = [
    `http://localhost:${port}`,
    `ws://localhost:${port}`,
  ];

  return (
    <DevtoolsProviderBase url={url}>
      {props.children}
      <DevtoolsPanel />
    </DevtoolsProviderBase>
  );
};
