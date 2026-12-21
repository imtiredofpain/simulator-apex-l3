import { useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { endpoints, http } from "@shared/api/endpoints";
import extractApiError from "@shared/api/extractApiError";
import { useDebouncedValue } from "@shared/hooks/useDebouncedValue";
import { buildAuditRequest, type AuditState, optionTitle } from "../model/filters";
import type { AuditLogFilterOptionsResponse, AuditLogSearchResponse } from "../types";

type User = { id: number; login: string };
type Organization = { id: number; name: string };
type Role = { name: string; color?: string | null };

const api = endpoints.auditLogs;

function useDirectory<T>(source: typeof api.users, enabled: boolean) {
  return useQuery({
    queryKey: [...source.__tags, "audit"],
    queryFn: async ({ signal }) => {
      const { data } = await http.get<{ data: T[] }>(source.url({}), { signal });
      if (!Array.isArray(data.data)) throw new Error("Справочник недоступен.");
      return data.data;
    },
    enabled,
    gcTime: 0,
    retry: false,
  });
}

export function forbidden(error: unknown) {
  return extractApiError(error).status === 403;
}

export function useAuditLog(state: AuditState, permissions: ReadonlySet<string>) {
  const request = buildAuditRequest(state, permissions);
  const text = [state.filters.search, state.filters.statusCodes].join("\n");
  const waiting = useDebouncedValue(text, 300) !== text;
  const options = useQuery({
    queryKey: api.filterOptions.__tags,
    queryFn: async ({ signal }) => {
      const { data } = await http.get<AuditLogFilterOptionsResponse>(api.filterOptions.url({}), {
        signal,
      });
      if (!Array.isArray(data.data?.sections) || !Array.isArray(data.data?.actions)) {
        throw new Error("Справочник действий недоступен.");
      }
      const labels = (values: typeof data.data.sections) =>
        new Map(values.map((item) => [item.value, optionTitle(item)]));
      return { sections: labels(data.data.sections), actions: labels(data.data.actions) };
    },
    staleTime: 60_000,
    gcTime: 0,
    retry: false,
  });
  const users = useDirectory<User>(api.users, permissions.has("Users.View"));
  const organizations = useDirectory<Organization>(
    endpoints.organizations.list,
    permissions.has("Organizations.View"),
  );
  const roles = useDirectory<Role>(api.roles, permissions.has("Roles.View"));
  // Тела операций доступны только root. Держим результаты лишь на время просмотра страницы.
  const instance = useId();
  const events = useQuery({
    queryKey: [...api.search.__tags, instance, request.body],
    queryFn: async ({ signal }) => {
      const { data } = await http.post<AuditLogSearchResponse>(api.search.url({}), request.body, {
        signal,
      });
      if (!Array.isArray(data?.data) || !data.pagination)
        throw new Error("Некорректный ответ журнала.");
      return data;
    },
    enabled: Boolean(request.body) && !waiting && !forbidden(options.error),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const directories = [options, users, organizations, roles].filter((query) => query.isEnabled);
  const retryDirectories = () => {
    for (const directory of directories) {
      if (directory.isError) void directory.refetch();
    }
  };

  return {
    events,
    waiting,
    error: request.error,
    forbidden: forbidden(options.error) || forbidden(events.error),
    directoryError: directories.some((directory) => directory.isError),
    retryDirectories,
    labels: {
      sections: options.data?.sections ?? new Map<number, string>(),
      actions: options.data?.actions ?? new Map<number, string>(),
      users: permissions.has("Users.View")
        ? new Map(users.data?.map((u) => [u.id, u.login]))
        : undefined,
      organizations: permissions.has("Organizations.View")
        ? new Map(organizations.data?.map((o) => [o.id, o.name]))
        : undefined,
      roles: new Map(
        permissions.has("Roles.View") ? roles.data?.map((role) => [role.name, role.color]) : [],
      ),
    },
  };
}

export type AuditLabels = ReturnType<typeof useAuditLog>["labels"];
