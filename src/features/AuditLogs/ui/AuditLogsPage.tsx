import { useState } from "react";
import { ArrowDown, ArrowUp, Inbox, Loader2, LockKeyhole, RefreshCw } from "lucide-react";
import { usePermissions } from "@shared/api/hooks/usePermissions";
import { SimplePage } from "@shared/components/SimplePage";
import { Button } from "@shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/components/ui/select";
import { forbidden, useAuditLog } from "../hooks/useAuditLog";
import { initialState } from "../model/filters";
import { Actor, AuditLogDetails, EventTime, ResultBadge } from "./AuditLogDetails";
import { AuditLogFilters } from "./AuditLogFilters";
import "./audit.css";

const title = "Журнал действий пользователя";

function AccessDenied() {
  return (
    <SimplePage
      title={title}
      contentComponent={
        <div role="alert" className="app-surface flex items-center justify-center gap-2 p-8 text-sm">
          <LockKeyhole className="size-4" /> Нет доступа к журналу действий пользователя.
        </div>
      }
    />
  );
}

export default function AuditLogsPage() {
  const access = usePermissions();
  if (access.isPending) return <SimplePage title={title} isLoading contentComponent={null} />;
  if (forbidden(access.error)) return <AccessDenied />;
  if (access.isError) {
    return (
      <SimplePage
        title={title}
        contentComponent={
          <div role="alert" className="app-surface p-8 text-center text-sm">
            Не удалось проверить права доступа.
            <Button variant="link" onClick={() => void access.refetch()}>
              Повторить
            </Button>
          </div>
        }
      />
    );
  }
  if (!access.data?.has("Audit.View")) return <AccessDenied />;
  return <AuditLogsTable permissions={access.data} />;
}

function AuditLogsTable({ permissions }: { permissions: ReadonlySet<string> }) {
  const [state, setState] = useState(initialState);
  const audit = useAuditLog(state, permissions);
  const { events, labels, waiting, error } = audit;
  if (audit.forbidden) return <AccessDenied />;
  const { page, size, ascending } = state;
  const rows = events.data?.data ?? [];
  const pagination = events.data?.pagination;
  const busy = waiting || events.isFetching;
  const SortIcon = ascending ? ArrowUp : ArrowDown;
  const refresh = () => {
    audit.retryDirectories();
    if (!error && !waiting) void events.refetch();
  };

  return (
    <SimplePage
      title={title}
      headerAction={
        <Button size="sm" variant="outline" disabled={busy || !!error} onClick={refresh}>
          <RefreshCw className={events.isFetching ? "animate-spin" : ""} /> Обновить
        </Button>
      }
      contentComponent={
        <div className="min-w-0 space-y-4">
          <AuditLogFilters
            filters={state.filters}
            labels={labels}
            error={error}
            onChange={(filters) => setState({ ...state, filters, page: 1 })}
          />
          {audit.directoryError && (
            <p role="status" className="text-sm text-muted-foreground">
              Не все справочники загрузились. Некоторые значения показаны по ID.
              <Button variant="link" size="sm" onClick={audit.retryDirectories}>
                Повторить
              </Button>
            </p>
          )}
          <section
            aria-label="События журнала"
            aria-busy={busy}
            className="app-surface audit-events min-w-0 overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                События
                {!error && !waiting && !events.isError && pagination && (
                  <span className="rounded-md bg-muted px-2 py-0.5 text-xs tabular-nums">
                    {pagination.total.toLocaleString("ru-RU")}
                  </span>
                )}
              </h2>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs font-normal text-muted-foreground"
                onClick={() => setState({ ...state, ascending: !ascending, page: 1 })}
              >
                <SortIcon />
                {ascending ? "Сначала старые" : "Сначала новые"}
              </Button>
            </div>
            {error ? (
              <div className="audit-message">Проверьте значения фильтров.</div>
            ) : waiting || events.isPending ? (
              <div role="status" className="audit-message">
                <Loader2 className="size-5 animate-spin" /> Загрузка событий…
              </div>
            ) : events.isError ? (
              <div role="alert" className="audit-message">
                Не удалось загрузить журнал действий.
                <Button variant="outline" size="sm" onClick={refresh}>
                  Повторить
                </Button>
              </div>
            ) : !rows.length ? (
              <div className="audit-message">
                <Inbox className="size-5" />
                События не найдены.
              </div>
            ) : (
              <table className="audit-table w-full table-fixed text-left text-sm">
                <thead className="border-b border-border/60 bg-muted/20 text-xs text-muted-foreground">
                  <tr>
                    <th aria-sort={ascending ? "ascending" : "descending"} className="w-[14%]">
                      Дата и время
                    </th>
                    <th className="w-[10%]">Результат</th>
                    <th className="w-[16%]">Пользователь</th>
                    <th className="w-[16%]">Организация</th>
                    <th className="w-[17%]">Действие / Раздел</th>
                    <th>Описание</th>
                    <th className="w-14">
                      <span className="sr-only">Подробности</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="reveal-data divide-y divide-border/70">
                  {rows.map((event) => (
                    <tr key={event.id} className="transition-colors hover:bg-muted/30">
                      <td className="text-xs text-muted-foreground">
                        <EventTime value={event.timestamp} />
                      </td>
                      <td>
                        <ResultBadge event={event} />
                      </td>
                      <td>
                        <Actor event={event} labels={labels} />
                      </td>
                      <td>{event.organizationName || "—"}</td>
                      <td>
                        <p className="font-medium">
                          {labels.actions.get(event.action) ?? event.action}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {labels.sections.get(event.section) ?? event.section}
                        </p>
                      </td>
                      <td>
                        <span className="line-clamp-2 text-xs leading-relaxed whitespace-pre-line">
                          {event.description || "—"}
                        </span>
                      </td>
                      <td>
                        <AuditLogDetails event={event} labels={labels} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-5 py-3 text-sm">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                На странице
                <Select
                  value={String(size)}
                  onValueChange={(value) => setState({ ...state, page: 1, size: Number(value) })}
                >
                  <SelectTrigger aria-label="Событий на странице" className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[25, 50, 100].map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page === 1 || busy || !!error}
                  onClick={() => setState({ ...state, page: page - 1 })}
                >
                  Назад
                </Button>
                <span className="text-xs tabular-nums">
                  {page}
                  {pagination && !waiting && page <= pagination.pages && ` из ${pagination.pages}`}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || !pagination || page >= pagination.pages || !!error}
                  onClick={() => setState({ ...state, page: page + 1 })}
                >
                  Далее
                </Button>
              </div>
            </div>
          </section>
        </div>
      }
    />
  );
}
