import { assembleEndpoints } from "@shared/api/endpoints/assemble";
import { authEndpoints } from "@features/Auth/endpoints";
import { statusEndpoints } from "@features/Status";
import getAxios from "./http";
import { linesEndpoints } from "@features/Lines";
import { controlModulesEndpoints } from "@features/ControlModules";
import { organizationsEndpoints } from "@features/Organizations";
import { productsEndpoints } from "@features/Products";
import { apiLogsEndpoints } from "@features/ApiLogs";
import { appSettingsEndpoints } from "@features/AppSettings/endpoints";
import { externalApiClientsEndpoints } from "@features/ExternalApiClients/endpoints";
import { auditLogsEndpoints } from "@features/AuditLogs/endpoints";
import { permissionsEndpoints } from "./hooks/permissionsEndpoints";
import { enumsEndpoints } from "./hooks/enums/endpoints";
import { packagesEndpoints } from "@features/Packages/endpoints";
import { tasksEndpoints } from '@features/Tasks/endpoints';
import { adminJobsEndpoints } from '@features/Tasks/admin/endpoints';
import { materialsEndpoints } from "@features/Materials";
import { documentsEndpoints } from "@features/Reports";
import { packsEndpoints } from "@features/Packs";
import { codeGenerationEndpoints } from "@features/CodeGeneration";
import { dashboardEndpoints } from "@features/Dashboard/endpoints";

export const endpoints = assembleEndpoints({
  auth: authEndpoints,
  status: statusEndpoints,
  lines: linesEndpoints,
  packages: packagesEndpoints,
  tasks: tasksEndpoints,
  adminJobs: adminJobsEndpoints,
  materials: materialsEndpoints,
  controlModules: controlModulesEndpoints,
  organizations: organizationsEndpoints,
  products: productsEndpoints,
  apiLogs: apiLogsEndpoints,
  externalApiClients: externalApiClientsEndpoints,
  appSettings: appSettingsEndpoints,
  auditLogs: auditLogsEndpoints,
  permissions: permissionsEndpoints,
  enums: enumsEndpoints,
  documents: documentsEndpoints,
  packs: packsEndpoints,
  codeGeneration: codeGenerationEndpoints,
  dashboard: dashboardEndpoints,
} as const);

export const http = getAxios();
export type Endpoints = typeof endpoints;
