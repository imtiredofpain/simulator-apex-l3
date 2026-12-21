import { defineEndpoints } from "@shared/api/endpoints/builder";

export const auditLogsEndpoints = defineEndpoints("auditLogs")((e) => ({
  search: e.post("search", "v1/admin/audit/search").tag("auditLogs:search"),
  filterOptions: e.get("filterOptions", "v1/admin/audit/filter-options").tag("auditLogs:filterOptions"),
  users: e.get("users", "v1/users").tag("users:list"),
  roles: e.get("roles", "v1/roles").tag("roles:list"),
}));
