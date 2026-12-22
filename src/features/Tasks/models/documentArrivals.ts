import type { JobDocumentItem } from "../admin/types";

type Row = Pick<JobDocumentItem, "id" | "createdAt">;

export function newDocumentIds(previous: readonly Row[] | undefined, current: readonly Row[]) {
  const added = new Set<string>();
  if (!previous) return added;

  // После завершения активного документа на страницу может подняться старая строка.
  const known = new Set(previous.map((row) => row.id));
  const latest = previous.reduce((date, row) => Math.max(date, Date.parse(row.createdAt) || 0), 0);
  for (const row of current) {
    if (!known.has(row.id) && Date.parse(row.createdAt) >= latest) added.add(row.id);
  }
  return added;
}
