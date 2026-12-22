import { defineEndpoints } from "@shared/api/endpoints/builder";
import type { Client, ClientQuery, CreateClient, Credentials, Organization } from "./types";

const path = "v1/admin/external-api-clients";

export const externalApiClientsEndpoints = defineEndpoints("externalApiClients")((e) => ({
  list: e.get("list", path).query<ClientQuery>().response<Client[]>().tag("admin-clients:list"),
  create: e.post("create", path).body<CreateClient>().response<Credentials>(),
  status: e.patch("status", path + "/:id/status").params<{ id: number }>().body<{ isActive: boolean }>().response<Client>(),
  organizations: e.get("organizations", "v1/admin/organizations").response<Organization[]>(),
}));
