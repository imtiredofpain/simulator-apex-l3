import { useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Activity, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, CircleAlert,
  FileText, ListFilter, RefreshCw, RotateCcw, X,
} from "lucide-react";
import { Button } from "@shared/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@shared/components/ui/select";
import { Skeleton } from "@shared/components/ui/skeleton";
import { PATHS } from "@shared/config/pathRoute";
import { cn } from "@shared/lib/utils";
import extractApiError from "@shared/api/extractApiError";
import { useAdminJobDocuments } from "../admin/hooks";
import type { AdminJobDto, JobDocumentFilter, JobDocumentGroup, JobDocumentItem } from "../admin/types";
import { changeDocumentFilters, pageSizes, readDocumentFilters } from "../models/documentFilters";
import { useDocumentArrivals } from "../hooks/useDocumentArrivals";
import "./documentArrivals.css";
import RetryDocumentButton from "./RetryDocumentButton";
import { formatDateTime } from "../models/formatDateTime";

const colors: Record<JobDocumentGroup, string> = {
  All: "bg-foreground",
  NeedsAttention: "bg-amber-500",
  Failed: "bg-destructive",
  Active: "bg-sky-500",
  Draft: "bg-slate-400",
  Completed: "bg-emerald-500",
  Cancelled: "bg-zinc-500",
};

const columns = "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_9rem_2rem_2rem] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_10rem_7rem_2rem] lg:gap-3";

function DocumentRow({ item, jobId, onStatus, selected, isNew }: {
  isNew: boolean;
  jobId: number;
  item: JobDocumentItem;
  onStatus: () => void;
  selected: boolean;
}) {
  const [open, setOpen] = useState(false);
  const number = item.documentNumber || item.id;
  const status = item.statusDescription || item.status || item.statusKey;
  return (
    <li className={cn("min-w-0 px-4 py-3 hover:bg-muted/25", isNew && "job-document-new")}>
      <div className={cn(columns, "relative")}>
        <div className="col-span-2 min-w-0 pr-10 sm:col-span-1 sm:pr-0">
          <Link className="inline-flex max-w-full items-center gap-1 font-semibold text-primary hover:underline"
            to={PATHS.reports.byId(item.documentType, item.id)}>
            <span className="break-all">{number}</span><ArrowUpRight className="size-3.5 shrink-0" />
          </Link>
          {isNew && (
            <span className="ml-2 inline-block rounded bg-primary px-1.5 py-0.5 align-middle text-[11px] font-medium text-primary-foreground">
              Новый
            </span>
          )}
          <div className="mt-0.5 text-xs text-muted-foreground [overflow-wrap:anywhere]">
            {item.documentDescription || item.documentType}
          </div>
        </div>
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <button type="button" onClick={onStatus} aria-pressed={selected}
            title={selected ? "Снять фильтр по статусу" : "Показать только этот статус"}
            className="group inline-flex max-w-full cursor-pointer items-center gap-2 rounded text-left text-sm hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
            <span className={cn("size-2 shrink-0 rounded-full", colors[item.group])} />
            <span className="[overflow-wrap:anywhere]">{status}</span>
            <ListFilter className={cn("size-3.5 shrink-0 text-muted-foreground group-hover:text-primary", selected && "text-primary")} />
          </button>
          {item.retryAt && <div className="mt-1 text-xs text-muted-foreground">Повтор {formatDateTime(item.retryAt)}</div>}
        </div>
        <div className="text-xs tabular-nums text-muted-foreground sm:text-sm">
          <span className="sm:hidden">Создан </span>{formatDateTime(item.createdAt)}
        </div>
        <RetryDocumentButton item={item} jobId={jobId} />
        <Button type="button" variant="ghost" size="icon-sm"
          className="absolute right-0 top-0 sm:static" onClick={() => setOpen(!open)}
          aria-expanded={open} aria-label={`Подробности документа ${number}`}>
          <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
        </Button>
      </div>
      {item.errorMessage && (
        <button type="button" className="mt-2 flex w-full cursor-pointer items-start gap-2 text-left text-xs leading-5 text-destructive"
          aria-expanded={open} onClick={() => setOpen(!open)}>
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <span className={cn("min-w-0", open ? "whitespace-pre-wrap [overflow-wrap:anywhere]" : "truncate")}>
            {item.errorMessage}
          </span>
        </button>
      )}
      {open && (
        <dl className="mt-3 grid gap-3 rounded-lg bg-muted/50 p-3 text-xs sm:grid-cols-2 xl:grid-cols-4 [&_dt]:mb-1 [&_dt]:text-muted-foreground">
          <div><dt>ID документа</dt><dd className="break-all font-mono">{item.id}</dd></div>
          <div><dt>Тип документа</dt><dd className="break-all">{item.documentType}</dd></div>
          <div><dt>Изменён</dt><dd>{formatDateTime(item.modifiedAt)}</dd></div>
          <div><dt>Обработан</dt><dd>{formatDateTime(item.processedAt)}</dd></div>
        </dl>
      )}
    </li>
  );
}

export default function DocumentsTab({ jobId, documents }: {
  jobId: number;
  documents: AdminJobDto["documents"];
}) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const filter = readDocumentFilters(params);
  const { group, documentType, statusKey, page, size } = filter;
  const change = (patch: Partial<JobDocumentFilter>) =>
    setParams(changeDocumentFilters(params, patch), { replace: true, state: location.state });
  const filtered = group !== "All" || !!documentType || !!statusKey;
  const query = useAdminJobDocuments(jobId, filter);
  const waiting = query.isPending || query.isPlaceholderData;
  const groups = query.data?.data.groups ?? [];
  const active = groups.find((entry) => entry.key === "Active");
  const added = useDocumentArrivals(
    JSON.stringify(filter),
    page === 1 && query.isFetchedAfterMount && !waiting ? query.data?.data.items : undefined,
  );
  const items = waiting ? [] : query.data?.data.items ?? [];
  const pagination = waiting ? undefined : query.data?.pagination;
  const types = useMemo(() => {
    // Карточка уже содержит типы всего задания, в том числе за пределами текущей страницы.
    const options = new Map<string, string>();
    for (const doc of documents ?? []) {
      options.set(doc.documentType, doc.documentDescription || doc.documentType);
    }
    if (documentType && !options.has(documentType)) options.set(documentType, documentType);
    return [...options].sort((a, b) => a[1].localeCompare(b[1], "ru"));
  }, [documents, documentType]);

  return (
    <section className="app-surface min-w-0 text-sm" aria-label="Документы задания">
      <div className="space-y-3 p-4">
        <div role="group" aria-label="Группа документов" className="flex flex-wrap gap-1.5">
          {active && (
            <button type="button" aria-pressed={group === "Active"}
              onClick={() => change({ group: group === "Active" ? "All" : "Active", statusKey: undefined })}
              className={cn("inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                group === "Active" ? "border-primary bg-primary text-primary-foreground" : "border-primary/40 text-primary hover:bg-primary/10")}>
              <Activity className="size-4" aria-hidden />
              Только активные
              <span className="tabular-nums">{active.count.toLocaleString("ru-RU")}</span>
            </button>
          )}
          {groups.filter(({ key }) => key !== "Active").map(({ key, description, count }) => (
            <button type="button" key={key} aria-pressed={group === key}
              onClick={() => change({ group: key })}
              className={cn("inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                group === key ? "border-primary/40 bg-primary/10 text-primary" : "border-border/80 hover:bg-muted")}>
              {key !== "All" && <span className={cn("size-2 rounded-full", colors[key])} />}
              {description}
              <span className="tabular-nums opacity-75">{count.toLocaleString("ru-RU")}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={documentType ?? "all"} onValueChange={(value) =>
            change({ documentType: value === "all" ? undefined : value, statusKey: undefined })}>
            <SelectTrigger aria-label="Тип документа" size="sm" className="max-w-full sm:w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все типы документов</SelectItem>
              {types.map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
          {statusKey && (
            <Button type="button" size="sm" variant="secondary" className="max-w-full shrink"
              onClick={() => change({ statusKey: undefined })} aria-label="Снять фильтр по статусу">
              <span className="truncate">{items[0]?.statusDescription || statusKey}</span><X />
            </Button>
          )}
          {filtered && (
            <Button type="button" size="sm" variant="ghost"
              onClick={() => change({ group: "All", documentType: undefined, statusKey: undefined })}>
              <RotateCcw /> Сбросить
            </Button>
          )}
          <Button type="button" className="ml-auto" size="sm" variant="outline"
            disabled={query.isFetching} onClick={() => void query.refetch()}>
            <RefreshCw className={cn(query.isFetching && "animate-spin")} /> Обновить
          </Button>
        </div>
      </div>
      <span className="sr-only" role="status">{added.size > 0 && `Новых документов — ${added.size}`}</span>
      {query.isError && (
        <div role="alert" className="border-t bg-destructive/5 p-4 text-destructive [overflow-wrap:anywhere]">
          Не удалось {query.data ? "обновить" : "загрузить"} документы. {extractApiError(query.error).message}
        </div>
      )}
      {waiting ? (
        <div role="status" aria-label="Загрузка документов" className="space-y-2 border-t p-4">
          {[1, 2, 3].map((id) => <Skeleton key={id} className="h-14 w-full" />)}
        </div>
      ) : items.length ? (
        <>
          <div className={cn(columns, "hidden border-y bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground sm:grid")}>
            <span>Документ</span><span>Статус</span><span>Создан</span>
          </div>
          <ul className="divide-y border-t sm:border-0">
            {items.map((item) => (
              <DocumentRow key={item.id} jobId={jobId} item={item} isNew={added.has(item.id)} selected={statusKey === item.statusKey}
                onStatus={() => change({ statusKey: statusKey === item.statusKey ? undefined : item.statusKey })} />
            ))}
          </ul>
        </>
      ) : !query.isError && (
        <div role="status" className="flex flex-col items-center gap-2 border-t px-4 py-10 text-center text-muted-foreground">
          <FileText className="size-6" />
          {page > 1 ? "На этой странице больше нет документов" : filtered ? "Нет документов с такими фильтрами" : "У задания пока нет документов"}
          {page > 1 && <Button variant="outline" size="sm" onClick={() => change({ page: 1 })}>На первую страницу</Button>}
        </div>
      )}
      {pagination && pagination.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-xs text-muted-foreground">
          <span aria-live="polite">Всего документов — {pagination.total.toLocaleString("ru-RU")}</span>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(size)} onValueChange={(value) => change({ size: Number(value) })}>
              <SelectTrigger aria-label="Документов на странице" size="sm" className="w-20"><SelectValue /></SelectTrigger>
              <SelectContent>
                {pageSizes.map((value) => <SelectItem key={value} value={String(value)}>{value}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="icon-sm" variant="outline" aria-label="Предыдущая страница" disabled={page <= 1}
              onClick={() => change({ page: Math.min(page - 1, pagination.pages) })}><ChevronLeft /></Button>
            <span className="tabular-nums">{page} из {pagination.pages}</span>
            <Button size="icon-sm" variant="outline" aria-label="Следующая страница" disabled={page >= pagination.pages}
              onClick={() => change({ page: page + 1 })}><ChevronRight /></Button>
          </div>
        </div>
      )}
    </section>
  );
}
