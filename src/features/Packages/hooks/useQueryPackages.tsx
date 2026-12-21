import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import { endpoints } from "@shared/api/endpoints";
import { useQuery } from "@tanstack/react-query";
import type { PackageDto } from "../types";
import { apiClientInn } from "@shared/api/httpInn";

const queryFn = () => endpoints.packages.list.call<PackageDto[]>(apiClientInn);

export function useQueryPackages() {
  const inn = useSelectedInn();
  return useQuery({
    queryKey: [...endpoints.packages.list.__tags, inn],
    enabled: Boolean(inn),
    queryFn,
  });
}
