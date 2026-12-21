import type { AuditLogSearchRequest, AuditEnumOptionDto } from "../types";

export type AuditFilters = {
  search: string;
  from: string;
  to: string;
  statusCodes: string;
  success: "all" | "yes" | "no";
  sections: number[];
  actions: number[];
  userIds: number[];
  organizationIds: number[];
};

export const emptyFilters: AuditFilters = {
  search: "",
  from: "",
  to: "",
  statusCodes: "",
  success: "all",
  sections: [],
  actions: [],
  userIds: [],
  organizationIds: [],
};

export type AuditState = {
  filters: AuditFilters;
  page: number;
  size: number;
  ascending: boolean;
};

export const initialState: AuditState = {
  filters: emptyFilters,
  page: 1,
  size: 50,
  ascending: false,
};

function localDate(value: string) {
  if (!value) return undefined;
  const date = new Date(value);
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (
    year < 1 ||
    date.getFullYear() !== year ||
    date.getMonth() + 1 !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function buildAuditRequest(
  { filters, page, size, ascending }: AuditState,
  permissions: ReadonlySet<string>,
): { body: AuditLogSearchRequest; error?: never } | { error: string; body?: never } {
  const search = filters.search.trim();
  if (search.length > 200) return { error: "Введите не более 200 символов для поиска." };
  const tokens = filters.statusCodes.split(/[\s,]+/).filter(Boolean);
  if (tokens.some((s) => !/^-?\d+$/.test(s) || Number(s) < -2147483648 || Number(s) > 2147483647)) {
    return { error: "Укажите целые коды результата через запятую или пробел." };
  }
  const from = localDate(filters.from);
  const to = localDate(filters.to);
  if (from === null || to === null) {
    return { error: "Укажите корректные дату и время." };
  }
  if (from && to && from > to) return { error: "Начало периода не может быть позже окончания." };

  const body: AuditLogSearchRequest = { page, size, ascending };
  if (search) body.search = search;
  if (from) body.from = from.toISOString();
  if (to) body.to = to.toISOString();
  if (filters.success !== "all") body.success = filters.success === "yes";
  if (tokens.length) body.statusCodes = [...new Set(tokens.map(Number))];
  if (filters.sections.length) body.sections = filters.sections;
  if (filters.actions.length) body.actions = filters.actions;
  if (permissions.has("Users.View") && filters.userIds.length) body.userIds = filters.userIds;
  if (permissions.has("Organizations.View") && filters.organizationIds.length) {
    body.organizationIds = filters.organizationIds;
  }
  return { body };
}

export function optionTitle(option: AuditEnumOptionDto) {
  const text = option.title.trim() || option.name;
  return text.charAt(0).toLocaleUpperCase("ru") + text.slice(1);
}
