import { lazy } from "react";
import { PATHS } from "@shared/config/pathRoute";
import type { RouteConfig } from "@shared/navigation/types";

export const AppSettingsRoutes = [
  {
    path: PATHS.appSettings.main,
    name: "appSettings",
    element: lazy(() => import("./ui/AppSettingsPage")),
    layout: "app",
    handle: { crumb: () => "Настройки L3" },
  },
] as const satisfies readonly RouteConfig[];
