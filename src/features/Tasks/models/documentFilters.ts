import { documentGroups, type JobDocumentFilter } from "../admin/types.ts";

export const pageSizes = [10, 25, 50, 100];

export function readDocumentFilters(params: URLSearchParams): JobDocumentFilter {
  const page = Number(params.get("docPage"));
  const size = Number(params.get("docSize"));
  return {
    group: documentGroups.find((key) => key === params.get("docGroup")) ?? "All",
    documentType: params.get("docType")?.trim() || undefined,
    statusKey: params.get("docStatus")?.trim() || undefined,
    page: Number.isInteger(page) && page > 0 && page <= 2147483647 ? page : 1,
    size: pageSizes.includes(size) ? size : pageSizes[0],
  };
}

export function changeDocumentFilters(params: URLSearchParams, patch: Partial<JobDocumentFilter>) {
  const filter = { ...readDocumentFilters(params), page: 1, ...patch };
  const next = new URLSearchParams(params);
  const fields = {
    docGroup: filter.group === "All" ? undefined : filter.group,
    docType: filter.documentType,
    docStatus: filter.statusKey,
    docPage: filter.page === 1 ? undefined : filter.page,
    docSize: filter.size === pageSizes[0] ? undefined : filter.size,
  };
  for (const [key, value] of Object.entries(fields)) {
    if (value) next.set(key, String(value));
    else next.delete(key);
  }
  return next;
}
