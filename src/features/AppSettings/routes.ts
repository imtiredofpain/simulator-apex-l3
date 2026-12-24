import { PATHS } from "@shared/config/pathRoute";
import type { RouteConfig } from "@shared/navigation/types";
import AppSettingsPage from "./ui/SettingsPage";

export const AppSettingsRoutes = [
  {
    path: PATHS.appSettings.main,
    name: "appSettings",
    element: AppSettingsPage,
    layout: "app",
    handle: { crumb: () => "Настройки L3" },
  },
] as const satisfies readonly RouteConfig[];
