import { useQuery } from "@tanstack/react-query";
import { endpoints, http } from "@shared/api/endpoints";

type Permission = { name: string; status: boolean };

export function usePermissions() {
  return useQuery({
    queryKey: [...endpoints.permissions.list.__tags, localStorage.getItem("token")],
    queryFn: () => endpoints.permissions.list.call<Permission[]>(http),
    select: ({ data }) => new Set(data.filter((p) => p.status).map((p) => p.name)),
    staleTime: 60_000,
    retry: false,
  });
}
