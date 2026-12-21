import { defineEndpoints } from "@shared/api/endpoints/builder";

export const permissionsEndpoints = defineEndpoints("permissions")((e) => ({
  list: e.get("list", "v1/permissions").tag("permissions:list"),
}));
