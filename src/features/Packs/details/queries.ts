import { useQuery } from "@tanstack/react-query";
import getAxios from "@shared/api/http";
import type { ApiEnvelope, ApiPagedEnvelope } from "@shared/api/contracts";
import type { PackContext, PackInformation } from "./types";

export function usePackInformation({ packId, inn }: PackContext) {
  return useQuery({
    queryKey: ["pack-details", inn, packId, "overview"],
    enabled: Boolean(inn),
    queryFn: async ({ signal }) => {
      const { data } = await getAxios().post<ApiEnvelope<PackInformation[]>>(
        "v1/packs/by-ids",
        [Number(packId)],
        {
          signal,
          headers: { Inn: inn },
          timeout: 15000,
        },
      );
      const pack = data.data.find(
        (item) => String(item.id) === packId && item.inn === inn,
      );
      if (!pack)
        throw new Error(
          "Пакет не найден в выбранной организации или недоступен.",
        );
      return pack;
    },
    retry: false,
  });
}

export function usePackRead<T>(
  { packId, inn }: PackContext,
  section: string,
  page?: number,
) {
  return useQuery({
    queryKey: ["pack-details", inn, packId, section, page],
    queryFn: async ({ signal }) => {
      const response = await getAxios().get<ApiPagedEnvelope<T>>(
        `v1/packs/${packId}/${section}`,
        {
          signal,
          headers: { Inn: inn },
          timeout: 15000,
          params: page ? { page, size: 25 } : undefined,
        },
      );
      return response.data;
    },
    enabled: Boolean(inn),
    retry: false,
  });
}

export function usePackChildren({ packId, inn }: PackContext, page: number) {
  return useQuery({
    queryKey: ["pack-details", inn, packId, "children", page],
    queryFn: async ({ signal }) => {
      const response = await getAxios().get<
        ApiEnvelope<{ items: PackInformation[] }> & {
          pagination: { hasNext: boolean };
        }
      >("v2/packs/search", {
        signal,
        headers: { Inn: inn },
        timeout: 15000,
        params: {
          parentId: packId,
          page,
          size: 25,
          sortBy: "createdAt",
          sortDesc: false,
        },
      });
      return {
        items: response.data.data.items.filter((item) => item.inn === inn),
        hasNext: response.data.pagination.hasNext,
      };
    },
    enabled: Boolean(inn),
    retry: false,
  });
}

export function usePackRelatedEntity(
  inn: string,
  path: string,
  id?: number | null,
) {
  return useQuery({
    queryKey: ["pack-related-entity", inn, path, id],
    enabled: Boolean(inn && id !== null && id !== undefined),
    queryFn: async ({ signal }) => {
      const response = await getAxios().get<
        ApiEnvelope<Record<string, unknown>>
      >(`${path}/${id}`, {
        signal,
        headers: { Inn: inn },
        timeout: 15000,
      });
      return response.data.data;
    },
    retry: false,
  });
}
