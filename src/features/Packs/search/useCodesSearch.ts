import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearchParams } from "react-router-dom";
import getAxios from "@shared/api/http";
import type { ApiEnvelope } from "@shared/api/contracts";
import { useDebouncedValue } from "@shared/hooks/useDebouncedValue";
import type { PackInformation } from "../details/types";
import {
  codesQuery,
  readCodesState,
  resetCodesFilters,
  updateCodesParams,
} from "./model";
import type { CodesFilters, CodesScope } from "./model";

export function useCodesSearch(inn: string, { packageId, jobId }: CodesScope) {
  const [params, setSearchParams] = useSearchParams();
  const location = useLocation();
  const setParams = (next: URLSearchParams, options?: { replace: boolean }) =>
    setSearchParams(next, { ...options, state: location.state });
  const state = useMemo(() => {
    const next = readCodesState(params);
    if (packageId !== undefined) next.filters.packageId = "";
    if (jobId !== undefined) {
      next.filters.jobId = "";
      next.filters.isReserved = "all";
      if (next.filters.hasError === "false") next.filters.hasError = "all";
    }
    return next;
  }, [params, packageId, jobId]);
  const built = useMemo(() => {
    try {
      return { ...codesQuery(state, { packageId, jobId }), error: "" };
    } catch (error) {
      return {
        search: "",
        count: "",
        error: error instanceof Error ? error.message : "Проверьте фильтры.",
      };
    }
  }, [state, packageId, jobId]);
  const settled = useDebouncedValue(built.search, 350);
  const waiting = settled !== built.search;
  const query = useQuery({
    queryKey: ["marking-codes", inn, built.search],
    queryFn: async ({ signal }) => {
      const { data } = await getAxios().get<
        ApiEnvelope<{ items: PackInformation[] }> & {
          pagination: { hasNext: boolean };
        }
      >("v2/packs/search", {
        signal,
        headers: { Inn: inn },
        params: new URLSearchParams(built.search),
        timeout: 30000,
      });
      return {
        items: data.data.items.filter((item) =>
          item.inn === inn && (jobId === undefined || item.reservedForJobId === jobId),
        ),
        hasNext: data.pagination.hasNext,
      };
    },
    enabled: Boolean(inn) && !waiting && !built.error,
    gcTime: 0,
    retry: false,
  });
  const update = <K extends keyof CodesFilters>(
    key: K,
    value: CodesFilters[K],
  ) =>
    // В BrowserRouter адрес обновляется до React-render. Читаем его при событии,
    // чтобы быстрые изменения разных полей не перезаписывали предыдущий фильтр.
    setParams(
      updateCodesParams(
        new URLSearchParams(window.location.search),
        key,
        value,
      ),
      {
        replace: true,
      },
    );
  const page = (value: number) =>
    setParams(
      updateCodesParams(
        new URLSearchParams(window.location.search),
        "page",
        value,
      ),
    );
  const size = (value: string) =>
    setParams(
      updateCodesParams(
        new URLSearchParams(window.location.search),
        "size",
        value,
      ),
    );
  const sort = (value: "createdAt" | "status" | "packageLevel") => {
    const previous = new URLSearchParams(window.location.search);
    const current = readCodesState(previous);
    const next = updateCodesParams(previous, "sortBy", value);
    setParams(
      updateCodesParams(
        next,
        "sortDesc",
        current.sortBy === value ? !current.sortDesc : true,
      ),
    );
  };
  const reset = () =>
    setParams(resetCodesFilters(new URLSearchParams(window.location.search)), {
      replace: true,
    });
  return {
    state,
    update,
    page,
    size,
    sort,
    reset,
    query,
    waiting,
    error: built.error,
    countParams: built.count,
  };
}
