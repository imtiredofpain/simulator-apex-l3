import { lazy } from "react";
import { PATHS } from "@shared/config/pathRoute";
import type { RouteConfig } from "@shared/navigation/types";

export const ExternalApiClientsRoutes = [
  {
    path: PATHS.externalApiClients.main,
    name: "externalApiClients",
    element: lazy(() => import("./ui/ExternalApiClientsPage")),
    layout: "app",
    handle: { crumb: () => "Внешние API-клиенты" },
  },
] as const satisfies readonly RouteConfig[];
