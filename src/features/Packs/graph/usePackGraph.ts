import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import getAxios from "@shared/api/http";
import type { ApiEnvelope } from "@shared/api/contracts";
import { normalizeRootPageSize, readPackGraph } from "./model";
import type {
  GraphPack,
  PackGraphOptions,
  PackGraphSnapshot,
  PackGraphSource,
} from "./types";

function graphSource(inn: string): PackGraphSource {
  const config = { headers: { Inn: inn }, timeout: 15000 };
  const source: PackGraphSource = {
    async search(filter, signal) {
      const params = new URLSearchParams();
      Object.entries({
        sortBy: "createdAt",
        sortDesc: true,
        ...filter,
      }).forEach(([key, value]) => {
        (Array.isArray(value) ? value : [value]).forEach((item) =>
          params.append(key, String(item)),
        );
      });
      const response = await getAxios().get<
        ApiEnvelope<{ items: GraphPack[] }> & {
          pagination: { hasNext: boolean };
        }
      >("v2/packs/search", { ...config, params, signal });
      const page = response.data.data.items;
      // Search возвращает незагруженную Children: корректный COUNT есть в проекции by-ids.
      const containers = page.filter(
        (node) =>
          filter.hasChildren === true ||
          ![10, "10", "UNIT"].includes(node.packageLevel),
      );
      const enriched = containers.length
        ? await source.byIds(
            containers.map((node) => node.id),
            signal,
          )
        : [];
      const byId = new Map(enriched.map((node) => [node.id, node]));
      return {
        items: page.map((node) => byId.get(node.id) ?? node),
        hasNext: response.data.pagination.hasNext,
      };
    },
    async byIds(ids, signal) {
      const response = await getAxios().post<ApiEnvelope<GraphPack[]>>(
        "v1/packs/by-ids",
        ids,
        { ...config, signal },
      );
      return response.data.data;
    },
  };
  return source;
}

export function usePackGraph(
  options: PackGraphOptions,
  live: boolean,
  revision: number,
) {
  const last = useRef<{ scope: string; snapshot: PackGraphSnapshot } | null>(
    null,
  );
  const scope = JSON.stringify([
    options.jobId,
    options.inn,
    options.page,
    options.focusId,
    revision,
    options.isRootOnly ?? true,
    normalizeRootPageSize(options.rootPageSize),
    options.onlyWithChildren ?? false,
  ]);
  return useQuery({
    queryKey: ["pack-graph", scope, options.expanded],
    queryFn: async ({ signal }) => {
      const previous =
        last.current?.scope === scope ? last.current.snapshot : undefined;
      const snapshot = await readPackGraph(
        graphSource(options.inn),
        options,
        AbortSignal.any([signal, AbortSignal.timeout(20000)]),
        previous,
      );
      signal.throwIfAborted();
      last.current = { scope, snapshot };
      return snapshot;
    },
    enabled: Boolean(options.inn),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === scope ? previous : undefined,
    refetchInterval: live ? 4000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: live,
    retry: 1,
    gcTime: 0,
  });
}
