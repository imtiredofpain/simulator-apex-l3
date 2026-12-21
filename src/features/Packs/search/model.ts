export const PAGE_SIZES = [25, 50, 75] as const;
export type TriState = "all" | "true" | "false";
export interface CodesFilters {
  ic: string;
  gtin: string;
  sn: string;
  lotNumber: string;
  statuses: string[];
  productionStatuses: string[];
  packageLevels: string[];
  isReserved: TriState;
  hasError: TriState;
  isRootOnly: boolean;
  createdFrom: string;
  createdTo: string;
  productionDateFrom: string;
  productionDateTo: string;
  expirationBefore: string;
  jobId: string;
  packageId: string;
  parentId: string;
}
export interface CodesSearchState {
  filters: CodesFilters;
  page: number;
  size: number;
  sortBy: "createdAt" | "status" | "packageLevel";
  sortDesc: boolean;
}

export const ADVANCED_KEYS: (keyof CodesFilters)[] = [
  "gtin",
  "sn",
  "lotNumber",
  "isReserved",
  "hasError",
  "isRootOnly",
  "createdFrom",
  "createdTo",
  "productionDateFrom",
  "productionDateTo",
  "expirationBefore",
  "jobId",
  "packageId",
  "parentId",
];

export function advancedKeys(inJob: boolean) {
  return inJob ? ADVANCED_KEYS.filter((key) => key !== "sn" && key !== "hasError") : ADVANCED_KEYS;
}

function positive(value: string | null, fallback: number, max = 2147483647) {
  const number = Number(value);
  return value &&
    /^\d+$/.test(value) &&
    Number.isSafeInteger(number) &&
    number > 0 &&
    number <= max
    ? number
    : fallback;
}

export function parseJobId(value: string) {
  return positive(value.trim().replace(/^#/, ""), 0) || undefined;
}

function triState(value: string | null): TriState {
  return value === "true" || value === "false" ? value : "all";
}
export function readCodesState(params: URLSearchParams): CodesSearchState {
  const multiple = (key: string) => [
    ...new Set(
      params
        .getAll(key)
        .flatMap((value) => value.split(","))
        .filter((value) => /^\d+$/.test(value)),
    ),
  ];
  const text = (key: string) => params.get(key) ?? "";
  const size = positive(params.get("size"), 25);
  const sort = params.get("sortBy");
  const reservation = triState(params.get("isReserved"));
  // В старых ссылках встречаются оба параметра. У свободных кодов задания нет.
  const jobId = reservation === "false" ? "" : text("jobId").trim();
  return {
    filters: {
      ic: text("ic"),
      gtin: text("gtin"),
      sn: text("sn"),
      lotNumber: text("lotNumber"),
      statuses: multiple("statuses"),
      productionStatuses: multiple("productionStatuses"),
      packageLevels: multiple("packageLevels"),
      isReserved: jobId ? "true" : reservation,
      hasError: triState(params.get("hasError")),
      isRootOnly: params.get("isRootOnly") === "true",
      createdFrom: text("createdFrom"),
      createdTo: text("createdTo"),
      productionDateFrom: text("productionDateFrom"),
      productionDateTo: text("productionDateTo"),
      expirationBefore: text("expirationBefore"),
      jobId,
      packageId: text("packageId"),
      parentId: text("parentId"),
    },
    page: positive(params.get("page"), 1),
    size: PAGE_SIZES.some((value) => value === size) ? size : 25,
    sortBy: sort === "status" || sort === "packageLevel" ? sort : "createdAt",
    sortDesc: params.get("sortDesc") !== "false",
  };
}

export function updateCodesParams(
  params: URLSearchParams,
  key: string,
  value: string | string[] | number | boolean,
) {
  const next = new URLSearchParams(params);
  next.delete(key);
  if (key === "isReserved") next.delete("jobId");
  if (key === "jobId") {
    next.delete("isReserved");
    // Очистка выбора задания оставляет все зарезервированные коды.
    if (value === "") next.set("isReserved", "true");
  }
  const items = Array.isArray(value) ? value : [String(value)];
  items
    .filter(
      (item) =>
        item !== "" &&
        item !== "all" &&
        !(key === "isRootOnly" && item === "false"),
    )
    .forEach((item) => next.append(key, item));
  if (key !== "page") next.delete("page");
  return next;
}

export function resetCodesFilters(params: URLSearchParams) {
  const next = new URLSearchParams();
  for (const key of ["size", "sortBy", "sortDesc", "tab"]) {
    const value = params.get(key);
    if (value !== null) next.set(key, value);
  }
  return next;
}

function dayBoundary(value: string, end: boolean) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new Error("Укажите корректную дату.");
  const date = new Date(`${value}T${end ? "23:59:59.999" : "00:00:00.000"}`);
  const [year, month, day] = value.split("-").map(Number);
  if (
    Number.isNaN(date.getTime()) ||
    year < 1 ||
    date.getFullYear() !== year ||
    date.getMonth() + 1 !== month ||
    date.getDate() !== day
  )
    throw new Error("Укажите существующую дату.");
  return date.toISOString();
}

export type CodesScope = { packageId?: number; jobId?: number };

export function codesQuery(state: CodesSearchState, scope: CodesScope = {}) {
  const params = new URLSearchParams();
  // Контекст открытой карточки важнее фильтров из адресной строки, в том числе после сброса.
  const f = { ...state.filters };
  if (scope.packageId !== undefined) f.packageId = String(scope.packageId);
  if (scope.jobId !== undefined) f.jobId = String(scope.jobId);
  const set = (key: string, value: string | number | boolean) =>
    params.append(key, String(value));
  for (const key of ["ic", "gtin", "sn", "lotNumber"] as const)
    if (f[key].trim()) set(key, f[key].trim());
  for (const key of [
    "statuses",
    "productionStatuses",
    "packageLevels",
  ] as const)
    f[key].forEach((value) => set(key, value));
  if (!f.jobId && f.isReserved !== "all") set("isReserved", f.isReserved);
  if (f.hasError !== "all") set("hasError", f.hasError);
  if (f.isRootOnly) set("isRootOnly", true);
  for (const key of ["jobId", "packageId", "parentId"] as const) {
    if (!f[key].trim()) continue;
    const value = positive(
      f[key].trim(),
      0,
      key === "parentId" ? Number.MAX_SAFE_INTEGER : 2147483647,
    );
    if (!value || (key !== "parentId" && value > 2147483647))
      throw new Error(
        "ID задания, упаковки и родителя должны быть целыми положительными числами.",
      );
    set(key, value);
  }
  for (const [from, to, label] of [
    ["createdFrom", "createdTo", "создания"],
    ["productionDateFrom", "productionDateTo", "производства"],
  ] as const) {
    if (f[from] && f[to] && f[from] > f[to])
      throw new Error(`Начало периода ${label} не может быть позже окончания.`);
  }
  for (const key of [
    "createdFrom",
    "createdTo",
    "productionDateFrom",
    "productionDateTo",
    "expirationBefore",
  ] as const) {
    if (f[key])
      set(
        key,
        dayBoundary(f[key], key.endsWith("To") || key === "expirationBefore"),
      );
  }
  const count = params.toString();
  set("page", state.page);
  set("size", state.size);
  set("sortBy", state.sortBy);
  set("sortDesc", state.sortDesc);
  return { search: params.toString(), count };
}

export function activeFilters(
  filters: CodesFilters,
  keys = Object.keys(filters) as (keyof CodesFilters)[],
) {
  return keys.filter((key) => {
    if (key === "isReserved" && filters.jobId) return false;
    const value = filters[key];
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "boolean") return value;
    return value !== "all" && value.trim() !== "";
  }).length;
}
