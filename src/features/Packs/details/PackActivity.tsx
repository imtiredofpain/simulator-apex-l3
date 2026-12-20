import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, FileText, History, Layers } from "lucide-react";
import { Badge } from "@shared/components/ui/badge";
import { Button } from "@shared/components/ui/button";
import { PATHS } from "@shared/config/pathRoute";
import { cn } from "@shared/lib/utils";
import { dateTime, Field, PageControls, ReadState } from "./components";
import { usePackRead } from "./queries";
import type {
  PackContext,
  PackDocumentItem,
  PackHistoryEntry,
  PackHistoryItem,
} from "./types";

function DocumentLink({
  id,
  type,
  name,
}: {
  id: string | null;
  type: string | null;
  name: string | null;
}) {
  return id && type ? (
    <Link
      className="break-all text-primary hover:underline"
      to={PATHS.reports.byId(type, id)}
      target="_blank"
      rel="noopener noreferrer"
    >
      {name || id}
    </Link>
  ) : (
    <span>{name || id || "—"}</span>
  );
}

function HistoryEntry({
  context,
  historyId,
}: {
  context: PackContext;
  historyId: number;
}) {
  const query = usePackRead<PackHistoryEntry>(context, `history/${historyId}`);
  const entry = query.data?.data;
  return (
    <div className="border-t border-border/60 bg-muted/10 p-4 sm:p-5">
      <ReadState query={query}>
        {entry && (
          <div className="space-y-4">
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Field label="Операция">{entry.operationType}</Field>
              <Field label="Действие">{entry.action || "—"}</Field>
              <Field label="Дата">{dateTime(entry.operationDate)}</Field>
              <Field label="Источник">
                {entry.source || entry.sourceType || "—"}
              </Field>
              <Field label="Документ">
                <DocumentLink
                  id={entry.documentId}
                  type={entry.documentType}
                  name={entry.documentNumber}
                />
              </Field>
              <Field label="Задание">
                {entry.jobId !== null ? (
                  <Link
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                    to={PATHS.tasks.byId(entry.jobId)}
                  >
                    #{entry.jobId}
                  </Link>
                ) : (
                  "—"
                )}
              </Field>
            </dl>
            {entry.comment && (
              <p className="rounded-xl border border-border/60 bg-card/50 p-4 text-sm">
                <span className="text-muted-foreground">Комментарий: </span>
                {entry.comment}
              </p>
            )}
            <div className="overflow-hidden rounded-xl border border-border/60">
              <div className="flex items-center gap-2 border-b border-border/60 bg-card/50 px-4 py-3 text-sm font-semibold">
                <Layers className="size-4 text-muted-foreground" />
                Изменённые значения{" "}
                <Badge variant="secondary">{entry.changes.length}</Badge>
              </div>
              {entry.changes.length ? (
                <div className="divide-y divide-border/50">
                  {entry.changes.map((change, index) => (
                    <div
                      key={`${change.field}:${index}`}
                      className="grid gap-2 p-4 text-sm sm:grid-cols-[minmax(120px,1fr)_minmax(0,1fr)_minmax(0,1fr)]"
                    >
                      <div>
                        <p className="font-medium">
                          {change.title || change.field}
                        </p>
                        {change.group && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {change.group}
                          </p>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="mb-1 text-xs text-muted-foreground">
                          Было
                        </p>
                        <p className="break-all rounded-lg bg-red-500/5 p-2 font-mono text-xs text-red-600 dark:text-red-400">
                          {change.oldValue ?? "—"}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="mb-1 text-xs text-muted-foreground">
                          Стало
                        </p>
                        <p className="break-all rounded-lg bg-emerald-500/5 p-2 font-mono text-xs text-emerald-700 dark:text-emerald-400">
                          {change.newValue ?? "—"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="p-4 text-sm text-muted-foreground">
                  Изменения значений не записаны.
                </p>
              )}
            </div>
          </div>
        )}
      </ReadState>
    </div>
  );
}

export function PackHistory({ context }: { context: PackContext }) {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const query = usePackRead<PackHistoryItem[]>(context, "history", page);
  const items = query.data?.data ?? [];
  const pagination = query.data?.pagination;
  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card/60">
      <div className="border-b border-border/60 px-5 py-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <History className="size-4 text-primary" />
          История изменений
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Операции с пакетом и значения полей до и после изменения.
        </p>
      </div>
      <ReadState query={query} empty={!items.length}>
        <div className="divide-y divide-border/60">
          {items.map((item) => (
            <article key={item.historyId}>
              <button
                type="button"
                className="flex w-full items-start gap-3 px-5 py-4 text-left transition-colors hover:bg-muted/20"
                aria-expanded={selected === item.historyId}
                onClick={() =>
                  setSelected((value) =>
                    value === item.historyId ? null : item.historyId,
                  )
                }
              >
                <span className="mt-0.5 rounded-lg border border-primary/15 bg-primary/5 p-2 text-primary">
                  <History className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {item.operationType || item.action || "Операция с пакетом"}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {dateTime(item.operationDate)}
                    {item.action ? ` · ${item.action}` : ""} · #{item.historyId}
                  </span>
                  {item.source && (
                    <span className="mt-1 block break-all text-xs text-muted-foreground">
                      {item.source}
                    </span>
                  )}
                  {item.highlights?.length > 0 && (
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {item.highlights.slice(0, 3).map((change, index) => (
                        <Badge
                          key={`${change.field}:${index}`}
                          variant="outline"
                          className="text-xs"
                        >
                          {change.title || change.field}
                        </Badge>
                      ))}
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <Badge variant="secondary">{item.changesCount} изм.</Badge>
                  <ChevronDown
                    className={cn(
                      "size-4 text-muted-foreground transition-transform motion-reduce:transition-none",
                      selected === item.historyId && "rotate-180",
                    )}
                  />
                </span>
              </button>
              {selected === item.historyId && (
                <HistoryEntry context={context} historyId={item.historyId} />
              )}
            </article>
          ))}
        </div>
      </ReadState>
      <PageControls
        page={page}
        total={pagination?.total}
        hasNext={page < (pagination?.pages ?? 0)}
        busy={query.isFetching}
        onChange={(value) => {
          setPage(value);
          setSelected(null);
        }}
      />
    </section>
  );
}

export function PackDocuments({ context }: { context: PackContext }) {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number | null>(null);
  const query = usePackRead<PackDocumentItem[]>(
    context,
    "document-history",
    page,
  );
  const items = query.data?.data ?? [];
  const pagination = query.data?.pagination;
  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card/60">
      <div className="border-b border-border/60 px-5 py-4">
        <h2 className="flex items-center gap-2 font-semibold">
          <FileText className="size-4 text-primary" />
          Документы пакета
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Документы, операции и участники движения пакета.
        </p>
      </div>
      <ReadState query={query} empty={!items.length}>
        <div className="divide-y divide-border/60">
          {items.map((item) => (
            <article key={item.historyId}>
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="rounded-lg border border-primary/15 bg-primary/5 p-2 text-primary">
                      <FileText className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">
                        <DocumentLink
                          id={item.documentId}
                          type={item.documentType}
                          name={item.documentNumber}
                        />
                      </p>
                      <p className="mt-1 break-all text-xs text-muted-foreground">
                        {item.documentType || "Тип документа не задан"}
                      </p>
                    </div>
                  </div>
                  <time className="text-xs text-muted-foreground">
                    {dateTime(item.operationDate)}
                  </time>
                </div>
                <div className="grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Операция</p>
                    <p className="mt-1">{item.operationType || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Отправитель</p>
                    <p className="mt-1 break-words">{item.senderName || "—"}</p>
                    {item.senderInn && (
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        ИНН {item.senderInn}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Получатель</p>
                    <p className="mt-1 break-words">
                      {item.receiverName || "—"}
                    </p>
                    {item.receiverInn && (
                      <p className="mt-1 font-mono text-xs text-muted-foreground">
                        ИНН {item.receiverInn}
                      </p>
                    )}
                  </div>
                </div>
                {item.hasChanges && (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-expanded={selected === item.historyId}
                    onClick={() =>
                      setSelected((value) =>
                        value === item.historyId ? null : item.historyId,
                      )
                    }
                  >
                    <History />
                    {selected === item.historyId
                      ? "Скрыть изменения"
                      : "Посмотреть изменения"}
                  </Button>
                )}
              </div>
              {selected === item.historyId && (
                <HistoryEntry context={context} historyId={item.historyId} />
              )}
            </article>
          ))}
        </div>
      </ReadState>
      <PageControls
        page={page}
        total={pagination?.total}
        hasNext={page < (pagination?.pages ?? 0)}
        busy={query.isFetching}
        onChange={(value) => {
          setPage(value);
          setSelected(null);
        }}
      />
    </section>
  );
}
