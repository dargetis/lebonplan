"use client";

import {
  DevtoolsPanel,
  DevtoolsProvider as DevtoolsProviderBase,
} from "@refinedev/devtools";
import React from "react";

/** Port par défaut Refine Devtools (aligné avec `refine dev`). Override : NEXT_PUBLIC_REFINE_DEVTOOLS_PORT */
const DEFAULT_DEVTOOLS_PORT = "5001";

export const DevtoolsProvider = (props: React.PropsWithChildren) => {
  const port =
    typeof process !== "undefined" &&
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
