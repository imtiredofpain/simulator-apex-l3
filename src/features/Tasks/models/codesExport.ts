import type { CodesFilters } from "@features/Packs/search/model";

export function codesExportQuery(format: number, filters: CodesFilters) {
  const values = (items: string[]) => (items.length ? items.map(Number) : undefined);
  return {
    format,
    packStatuses: values(filters.statuses),
    productionStatuses: values(filters.productionStatuses),
    packageLevels: values(filters.packageLevels),
  };
}
