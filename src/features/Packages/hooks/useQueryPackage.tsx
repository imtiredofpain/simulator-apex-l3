import { useQuery } from "@tanstack/react-query";
import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import { endpoints } from "@shared/api/endpoints";
import { apiClientInn } from "@shared/api/httpInn";
import type { ApiEnvelope } from "@shared/api/contracts";
import type { PackageDtoAdvanced, PackageTemplateDto } from "../types";

export function useQueryPackage(id?: string) {
  const inn = useSelectedInn();
  const endpoint = endpoints.packages.byId;
  return useQuery({
    queryKey: [...endpoint.__tags, inn, id],
    enabled: Boolean(id && inn),
    queryFn: async ({ signal }) => {
      const { data } = await apiClientInn.get<ApiEnvelope<PackageDtoAdvanced>>(endpoint.url({ id }), {
        signal,
      });
      return data.data;
    },
  });
}

export function usePackageTemplates(productGroup: number | undefined, packageLevel: string) {
  const inn = useSelectedInn();
  const endpoint = endpoints.packages.templates;
  return useQuery({
    queryKey: [...endpoint.__tags, inn, productGroup, packageLevel],
    enabled: Boolean(inn && packageLevel) && productGroup != null,
    queryFn: async ({ signal }) => {
      const { data } = await apiClientInn.get<ApiEnvelope<PackageTemplateDto[]>>(
        endpoint.url({}, { productGroup, packageLevel }),
        { signal },
      );
      return data.data;
    },
  });
}
