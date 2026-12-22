import { endpoints, http } from '@shared/api/endpoints';
import type { ApiEnvelope } from '@shared/api/contracts';
import { useQuery } from '@tanstack/react-query';
import type { DashboardDto, DashboardPacksDto } from '../types';

const { system, packs } = endpoints.dashboard;

export function useQueryDashboard() {
  return useQuery({
    queryKey: [...system.__tags, 'summary'],
    queryFn: async ({ signal }) =>
      (await http.get<ApiEnvelope<DashboardDto>>(system.url({}, { includePacks: false }), { signal })).data,
    refetchOnWindowFocus: true,
    refetchInterval: 5000,
    gcTime: 0,
    retry: false,
  });
}

function usePackStats(exact: boolean) {
  return useQuery({
    queryKey: [...packs.__tags, exact],
    queryFn: async ({ signal }) =>
      (await http.get<ApiEnvelope<DashboardPacksDto>>(packs.url({}, { exact }), { signal })).data.data,
    // Полный подсчёт запускается только кнопкой. Фокус окна и таймер сводки его не повторяют.
    enabled: !exact,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
    retry: false,
  });
}

export function useDashboardPacks() {
  const preview = usePackStats(false);
  const exact = usePackStats(true);
  const counts = exact.data?.counts ?? preview.data?.counts;
  return {
    counts,
    estimate: preview.data?.estimatedTotal,
    loading: preview.isLoading && !counts,
    counting: exact.isFetching,
    failed: exact.isError || (preview.isError && !counts),
    count: () => void exact.refetch({ cancelRefetch: false }),
    refreshEstimate: () => void preview.refetch({ cancelRefetch: false }),
  };
}
