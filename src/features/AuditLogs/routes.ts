import { lazy } from "react";
import { PATHS } from "@shared/config/pathRoute";
import type { RouteConfig } from "@shared/navigation/types";

export const AuditLogsRoutes = [
  {
    path: PATHS.auditLogs.main,
    name: "auditLogs",
    element: lazy(() => import("./ui/AuditLogsPage")),
    layout: "app",
    handle: { crumb: () => "Журнал действий" },
  },
] as const satisfies readonly RouteConfig[];
