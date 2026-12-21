export const PAGE_SIZES = [25, 50, 75];

const positiveId = (value: string | null) =>
  value && /^\d+$/.test(value) && Number(value) > 0 && Number(value) <= 2147483647
    ? Number(value)
    : undefined;

export function packageSearch(params: URLSearchParams) {
  const size = Number(params.get("size"));
  const buffer = params.get("buffer");
  const levels = [
    ...new Set(
      params
        .getAll("level")
        .map(positiveId)
        .filter((id) => id !== undefined),
    ),
  ];
  return {
    Page: positiveId(params.get("page")) ?? 1,
    Size: PAGE_SIZES.includes(size) ? size : 25,
    SearchQuery: params.get("q")?.trim() || undefined,
    ProductId: positiveId(params.get("product")),
    PackageLevels: levels,
    IsEnabledBuffer: buffer === "true" || buffer === "false" ? buffer === "true" : undefined,
  };
}

export function updatePackageSearch(params: URLSearchParams, key: string, value: string | string[]) {
  const next = new URLSearchParams(params);
  next.delete(key);
  if (key !== "page") next.delete("page");
  for (const item of Array.isArray(value) ? value : [value]) {
    if (item) next.append(key, item);
  }
  return next;
}
