import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { CircleAlert, Inbox, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@shared/components/ui/button";
import { Badge } from "@shared/components/ui/badge";
import type { EnumsUnits } from "@shared/api/hooks/enums/types";
import extractApiError from "@shared/api/extractApiError";

export function dateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date.getUTCFullYear() <= 1
    ? "—"
    : date.toLocaleString("ru-RU");
}

export function Field({
  label,
  children,
  mono = false,
}: {
  label: string;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0 border-t border-border/70 pt-3 pb-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={`mt-1.5 [overflow-wrap:anywhere] text-sm font-medium ${mono ? "font-mono" : ""}`}
      >
        {children ?? "—"}
      </dd>
    </div>
  );
}

export function StatusBadge({
  value,
  values,
}: {
  value: string | number;
  values?: EnumsUnits<{ color: string }>;
}) {
  const item =
    values?.[String(value)] ??
    Object.values(values ?? {}).find((entry) => entry.name === String(value));
  const color = item?.color?.replace(/^#/, "");
  const validColor =
    color && /^[\da-f]{6}$/i.test(color) ? `#${color}` : undefined;
  return (
    <Badge
      variant="secondary"
      className="max-w-full whitespace-normal text-left"
      style={
        validColor
          ? {
              color: `color-mix(in srgb, ${validColor} 52%, var(--foreground))`,
              backgroundColor: `${validColor}20`,
            }
          : undefined
      }
    >
      {item?.description || item?.name || String(value)}
    </Badge>
  );
}

export function ReadState({
  query,
  empty = false,
  children,
}: {
  query: Pick<UseQueryResult, "isPending" | "isError" | "error" | "refetch">;
  empty?: boolean;
  children: ReactNode;
}) {
  if (query.isPending)
    return (
      <div
        role="status"
        className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground"
      >
        <Loader2 className="size-5 animate-spin" />
        Загрузка данных…
      </div>
    );
  if (query.isError)
    return (
      <div
        role="alert"
        className="flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <CircleAlert className="size-6 text-destructive" />
        <p className="text-sm">{extractApiError(query.error).message}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void query.refetch()}
        >
          <RefreshCw />
          Повторить
        </Button>
      </div>
    );
  if (empty)
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <Inbox className="size-7 opacity-60" />В этом разделе пока нет записей
      </div>
    );
  return children;
}

export function PageControls({
  page,
  total,
  hasNext,
  busy,
  onChange,
}: {
  page: number;
  total?: number;
  hasNext: boolean;
  busy: boolean;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3 text-sm">
      <span className="text-muted-foreground">
        {total !== undefined
          ? `Всего: ${total.toLocaleString("ru-RU")} · `
          : ""}
        По 25 записей
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || busy}
          onClick={() => onChange(page - 1)}
        >
          Назад
        </Button>
        <span className="px-1 tabular-nums">{page}</span>
        <Button
          variant="outline"
          size="sm"
          disabled={!hasNext || busy}
          onClick={() => onChange(page + 1)}
        >
          Далее
        </Button>
      </div>
    </div>
  );
}
