import { useQuery } from "@tanstack/react-query";
import { endpoints, http } from "@shared/api/endpoints";
import type { ApiPagedEnvelope } from "@shared/api/contracts";
import type { Client, ClientQuery, Organization, Permission } from "./types";

const api = endpoints.externalApiClients;
const options = { gcTime: 0, retry: false } as const;

export function useClients(query: ClientQuery, waiting: boolean) {
  return useQuery({
    ...options,
    queryKey: [...api.list.__tags, query],
    queryFn: async ({ signal }) => {
      const result = await http.get<ApiPagedEnvelope<Client[]>>(api.list.url({}, query), { signal });
      if (!Array.isArray(result.data.data) || !result.data.pagination) throw new Error("Некорректный ответ API");
      return result.data;
    },
    enabled: !waiting,
  });
}

export function useClientOrganizations() {
  return useQuery({
    ...options,
    queryKey: ["admin-clients:organizations"],
    queryFn: async () => (await api.organizations.call<Organization[]>(http)).data,
  });
}

export function useClientPermissions(enabled: boolean) {
  return useQuery({
    ...options,
    queryKey: ["admin-clients:permissions"],
    queryFn: async () => (await endpoints.permissions.list.call<Permission[]>(http)).data,
    enabled,
  });
}
