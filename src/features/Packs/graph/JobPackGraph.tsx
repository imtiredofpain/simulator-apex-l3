import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { PackDetailsLink } from "../ui/PackDetailsLink";
import {
  Activity,
  CircleAlert,
  ChevronsDownUp,
  GitBranch,
  Link2,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Search,
  Unlink,
  X,
} from "lucide-react";
import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { Checkbox } from "@shared/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/components/ui/select";
import extractApiError from "@shared/api/extractApiError";
import {
  CHILD_PAGE_SIZE,
  collapsePackBranch,
  layoutPackGraph,
  MAX_EXPANDED_BRANCHES,
  MAX_GRAPH_NODES,
  MAX_ROOT_PAGE,
  normalizeRootPageSize,
  packLevel,
  ROOT_PAGE_SIZE,
  ROOT_PAGE_SIZE_OPTIONS,
} from "./model";
import { PackGraphCanvas } from "./PackGraphCanvas";
import { usePackGraph } from "./usePackGraph";

export default function JobPackGraph({ jobId }: { jobId: number }) {
  const inn = useSelectedInn();
  if (!inn)
    return (
      <div className="rounded-2xl border border-dashed p-12 text-center text-sm text-muted-foreground">
        Выберите организацию, чтобы увидеть связи пакетов задания.
      </div>
    );
  return (
    <JobPackGraphContent key={`${jobId}:${inn}`} jobId={jobId} inn={inn} />
  );
}

function JobPackGraphContent({ jobId, inn }: { jobId: number; inn: string }) {
  const [live, setLive] = useState(true);
  const [page, setPage] = useState(1);
  const [rootPageSize, setRootPageSize] = useState(() => {
    try {
      return normalizeRootPageSize(
        Number(localStorage.getItem("pack-graph:root-page-size")),
      );
    } catch {
      return ROOT_PAGE_SIZE;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("pack-graph:root-page-size", String(rootPageSize));
    } catch {
      /* В ограниченном браузере настройка остаётся в памяти. */
    }
  }, [rootPageSize]);
  const [isRootOnly, setIsRootOnly] = useState(true);
  const [onlyWithChildren, setOnlyWithChildren] = useState(false);
  const rootOnlyId = useId();
  const withChildrenId = useId();
  const pageSizeId = useId();
  const [focusId, setFocusId] = useState<number>();
  const [search, setSearch] = useState("");
  const [searchError, setSearchError] = useState("");
  const [expanded, setExpanded] = useState<Record<number, number>>({});
  const [selectedId, setSelectedId] = useState<number>();
  const [revision, setRevision] = useState(0);
  const [viewRevision, setViewRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const query = usePackGraph(
    {
      jobId,
      inn,
      page,
      rootPageSize,
      focusId,
      isRootOnly,
      onlyWithChildren,
      expanded,
    },
    live,
    revision,
  );
  const graph = query.data;
  const expandedIds = Object.keys(expanded).map(Number);
  const collapsed =
    graph?.nodes
      .filter((node) => !expandedIds.includes(node.id))
      .map((node) => node.id) ?? [];
  const selected = graph?.nodes.find((node) => node.id === selectedId);
  const visible = layoutPackGraph(graph?.nodes ?? [], collapsed);
  const edgeCount = visible.edges.length;
  const time = graph
    ? new Date(graph.updatedAt).toLocaleTimeString("ru-RU")
    : "—";
  const reset = (nextPage = 1, nextFocus?: number) => {
    setPage(nextPage);
    setFocusId(nextFocus);
    setExpanded({});
    setNotice("");
    setSelectedId(undefined);
    setRevision((value) => value + 1);
  };
  const find = (event: FormEvent) => {
    event.preventDefault();
    const id = Number(search.trim());
    if (!/^\d+$/.test(search.trim()) || !Number.isSafeInteger(id) || id <= 0) {
      setSearchError("Введите целый положительный ID пакета.");
      return;
    }
    setSearchError("");
    reset(1, id);
    setSelectedId(id);
  };
  const toggle = (id: number) => {
    const open = Object.hasOwn(expanded, id);
    setNotice("");
    setSelectedId(id);
    if (open) {
      setExpanded((value) => collapsePackBranch(value, id, graph?.nodes ?? []));
    } else {
      if (visible.nodes.length >= MAX_GRAPH_NODES) {
        setNotice(
          `На холсте уже ${MAX_GRAPH_NODES} пакетов. Сверните другую ветку или нажмите «Свернуть всё».`,
        );
        return;
      }
      if (
        (graph?.nodes.filter((node) => Object.hasOwn(expanded, node.id))
          .length ?? 0) >= MAX_EXPANDED_BRANCHES
      ) {
        setNotice(
          `Можно раскрыть до ${MAX_EXPANDED_BRANCHES} веток. Сверните другую ветку или нажмите «Свернуть всё».`,
        );
        return;
      }
      setExpanded((value) => ({
        ...value,
        [id]: value[id] ?? CHILD_PAGE_SIZE,
      }));
    }
  };
  const collapseAll = () => {
    setExpanded({});
    setSelectedId(undefined);
    setNotice("");
    setViewRevision((value) => value + 1);
  };

  return (
    <section
      className="overflow-hidden rounded-2xl border border-border/70 bg-card/60"
      aria-label="Связи пакетов задания"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-primary/20 bg-primary/10 p-2.5 text-primary">
            <GitBranch className="size-5" />
          </div>
          <div>
            <h2 className="font-semibold">Связи пакетов</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Текущая вложенность сверху вниз. Раскрывайте нужные пакеты.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={expandedIds.length === 0}
            onClick={collapseAll}
          >
            <ChevronsDownUp />
            Свернуть всё
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={live}
            onClick={() => setLive((value) => !value)}
          >
            {live ? <Pause /> : <Play />}
            {live ? "Пауза" : "Продолжить"}
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            title="Обновить связи"
            aria-label="Обновить связи"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>
      {notice && (
        <p
          role="status"
          className="border-b border-border/60 px-5 py-2 text-sm text-amber-600 dark:text-amber-400"
        >
          {notice}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          {!focusId && (
            <label
              htmlFor={rootOnlyId}
              className="flex cursor-pointer items-center gap-2"
              title="Показывать только пакеты без родителя"
            >
              <Checkbox
                id={rootOnlyId}
                checked={isRootOnly}
                aria-label="Только корневые пакеты"
                onCheckedChange={(checked) => {
                  setIsRootOnly(checked === true);
                  reset();
                  setSearch("");
                  setSearchError("");
                }}
              />
              Только корневые пакеты
            </label>
          )}
          {!focusId && (
            <label
              htmlFor={withChildrenId}
              className="flex cursor-pointer items-center gap-2"
              title="Начинать обзор только с пакетов, у которых есть непосредственные дети"
            >
              <Checkbox
                id={withChildrenId}
                checked={onlyWithChildren}
                aria-label="Только с вложениями"
                onCheckedChange={(checked) => {
                  setOnlyWithChildren(checked === true);
                  reset();
                  setSearch("");
                  setSearchError("");
                }}
              />
              Только с вложениями
            </label>
          )}
          {!focusId && (
            <div className="flex items-center gap-2">
              <label htmlFor={pageSizeId}>Пакетов на странице</label>
              <Select
                value={String(rootPageSize)}
                onValueChange={(value) => {
                  setRootPageSize(normalizeRootPageSize(Number(value)));
                  reset();
                  setSearch("");
                  setSearchError("");
                }}
              >
                <SelectTrigger
                  id={pageSizeId}
                  size="sm"
                  className="w-20"
                  aria-label="Пакетов на странице"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROOT_PAGE_SIZE_OPTIONS.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span
              className={`size-2 rounded-full ${live ? "bg-emerald-500" : "bg-muted-foreground"}`}
            />
            {live ? "Каждые 4 сек." : "Обновление на паузе"}
          </span>
          <span>
            <strong className="font-semibold tabular-nums">
              {visible.nodes.length}
            </strong>{" "}
            <span className="text-muted-foreground">пакетов</span>
          </span>
          <span>
            <strong className="font-semibold tabular-nums">{edgeCount}</strong>{" "}
            <span className="text-muted-foreground">связей в выборке</span>
          </span>
        </div>
        <form
          onSubmit={find}
          className="flex items-center gap-2"
          aria-label="Поиск пакета по ID"
        >
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              className="h-9 w-44 pl-8"
              aria-label="ID пакета"
              placeholder="Найти пакет по ID"
              inputMode="numeric"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setSearchError("");
              }}
              aria-invalid={Boolean(searchError)}
            />
          </div>
          <Button type="submit" size="sm" variant="secondary">
            Найти
          </Button>
        </form>
      </div>
      {searchError && (
        <p
          role="alert"
          className="border-b border-border px-5 py-2 text-sm text-destructive"
        >
          {searchError}
        </p>
      )}
      {query.isError && (
        <div
          role="alert"
          className="flex items-start gap-2 border-b border-destructive/20 bg-destructive/5 px-5 py-3 text-sm"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div>
            <p className="font-medium">Не удалось обновить связи</p>
            <p className="text-muted-foreground">
              {extractApiError(query.error).message ||
                "Проверьте доступность API."}
              {graph ? " На холсте последняя успешная выборка." : ""}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => void query.refetch()}
          >
            Повторить
          </Button>
        </div>
      )}
      {focusId && (
        <div className="flex items-center justify-between border-b border-border/60 bg-primary/5 px-5 py-2 text-sm">
          <span>
            Вложения пакета <strong>#{focusId}</strong>
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              reset();
              setSearch("");
            }}
          >
            <X />
            Сбросить поиск
          </Button>
        </div>
      )}

      <div className="grid min-w-0 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div className="relative min-w-0">
          <PackGraphCanvas
            key={`${page}:${focusId}:${revision}:${viewRevision}`}
            nodes={graph?.nodes ?? []}
            changes={graph?.changes ?? []}
            updatedAt={graph?.updatedAt ?? 0}
            collapsed={collapsed}
            expanded={expandedIds}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onToggle={toggle}
          />
          {!graph?.nodes.length && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 pb-16 text-center">
              {query.isFetching ? (
                <Loader2 className="size-7 animate-spin text-primary" />
              ) : (
                <GitBranch className="size-9 text-muted-foreground/60" />
              )}
              <p className="font-medium">
                {query.isFetching
                  ? "Собираем структуру упаковки…"
                  : query.isError
                    ? "Данные пока недоступны"
                    : "В этом обзоре пока нет пакетов"}
              </p>
              <p className="max-w-sm text-sm text-muted-foreground">
                {query.isFetching
                  ? "Загружаем небольшую часть задания"
                  : query.isError
                    ? "Повторите загрузку или найдите другой пакет по ID."
                    : "Переключите обзор или найдите пакет по ID. Дочерние пакеты загружаются при раскрытии."}
              </p>
            </div>
          )}
          {query.isFetching && graph && (
            <span
              role="status"
              className="absolute right-4 top-4 flex items-center gap-2 rounded-full border border-border bg-card/90 px-3 py-1.5 text-xs text-muted-foreground"
            >
              <Loader2 className="size-3 animate-spin" />
              Обновление
            </span>
          )}
        </div>

        <aside className="flex flex-col border-t border-border/60 bg-muted/10 xl:border-l xl:border-t-0">
          <div className="border-b border-border/60 p-4">
            <h3 className="text-sm font-semibold">Пакет на холсте</h3>
            {selected ? (
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span
                    className="pack-graph-legend-level"
                    data-tone={packLevel(selected.packageLevel).tone}
                  >
                    {packLevel(selected.packageLevel).name}
                  </span>
                  <span className="font-mono text-sm">#{selected.id}</span>
                </div>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Код</dt>
                    <dd className="mt-1 break-all font-mono text-xs leading-relaxed">
                      {selected.code?.ic || "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Родитель</dt>
                    <dd>
                      {selected.parentId === null ? (
                        "Нет"
                      ) : graph?.nodes.some(
                          (node) => node.id === selected.parentId,
                        ) ? (
                        <button
                          className="text-primary underline-offset-4 hover:underline"
                          type="button"
                          onClick={() => setSelectedId(selected.parentId!)}
                        >
                          #{selected.parentId}
                        </button>
                      ) : (
                        <span title="Родитель вне выборки этого задания и организации">
                          #{selected.parentId} · вне обзора
                        </span>
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Вложенных пакетов</dt>
                    <dd className="tabular-nums">
                      {selected.childrenCount.toLocaleString("ru-RU")}
                    </dd>
                  </div>
                  {selected.code?.lotNumber && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-muted-foreground">Партия</dt>
                      <dd className="break-all">{selected.code.lotNumber}</dd>
                    </div>
                  )}
                </dl>
                {(selected.childrenCount > 0 ||
                  Object.hasOwn(expanded, selected.id)) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => toggle(selected.id)}
                  >
                    {Object.hasOwn(expanded, selected.id)
                      ? "Свернуть ветку"
                      : "Раскрыть ветку"}
                  </Button>
                )}
                {Object.hasOwn(expanded, selected.id) &&
                  graph?.hasMoreChildren.includes(selected.id) && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Показана часть содержимого упаковки.
                      </p>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        disabled={
                          (expanded[selected.id] ?? CHILD_PAGE_SIZE) >= 48
                        }
                        onClick={() =>
                          setExpanded((value) => ({
                            ...value,
                            [selected.id]: Math.min(
                              48,
                              (value[selected.id] ?? CHILD_PAGE_SIZE) +
                                CHILD_PAGE_SIZE,
                            ),
                          }))
                        }
                      >
                        Показать больше детей
                      </Button>
                    </div>
                  )}
                <Button asChild variant="link" size="sm" className="h-auto p-0">
                  <PackDetailsLink packId={selected.id} inn={inn}>
                    Открыть карточку пакета
                  </PackDetailsLink>
                </Button>
              </div>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Выберите пакет, чтобы увидеть его код, родителя и содержимое.
              </p>
            )}
          </div>
          <div className="flex-1 p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Activity className="size-4 text-muted-foreground" />
              Изменения связей
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Наблюдаемые пакеты · с открытия холста
            </p>
            <div
              className="mt-4 max-h-72 space-y-3 overflow-y-auto"
              role="log"
              aria-label="Изменения связей пакетов"
              aria-live="polite"
            >
              {!graph?.changes.length && (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Здесь появятся новые связи, переносы и разрывы между
                  обновлениями.
                </p>
              )}
              {graph?.changes.map((change) => (
                <div
                  key={change.key}
                  className="flex gap-2 text-xs leading-relaxed"
                >
                  {change.to === null ? (
                    <Unlink className="mt-0.5 size-3.5 shrink-0 text-red-400" />
                  ) : (
                    <Link2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      #{change.childId}{" "}
                      {change.from !== null && change.to !== null
                        ? "перемещён"
                        : change.to === null
                          ? "отсоединён"
                          : "присоединён"}
                    </p>
                    <p className="text-muted-foreground">
                      {change.from !== null
                        ? `Из #${change.from}`
                        : "Без родителя"}
                      {change.to !== null
                        ? ` в #${change.to}`
                        : " · без родителя"}
                    </p>
                  </div>
                  <time className="text-muted-foreground">
                    {new Date(change.at).toLocaleTimeString("ru-RU", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </time>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border/60 p-4">
            {[40, 30, 25, 20, 10].map((level) => (
              <span
                key={level}
                className="pack-graph-legend-level"
                data-tone={packLevel(level).tone}
              >
                {packLevel(level).name}
              </span>
            ))}
          </div>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-5 py-3 text-xs text-muted-foreground">
        <div className="space-y-1">
          <p>
            Последнее обновление: <span className="tabular-nums">{time}</span> ·
            ИНН {inn}
          </p>
          <p>
            До {MAX_GRAPH_NODES} пакетов и {MAX_EXPANDED_BRANCHES} раскрытых
            веток. Изменения между опросами могут быть пропущены.
          </p>
          {graph?.limited && (
            <p className="text-amber-600 dark:text-amber-400">
              Достигнут предел обзора. Найдите нужный пакет по ID или сверните
              другие ветки.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!focusId && (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1 || query.isFetching}
                onClick={() => reset(page - 1)}
              >
                Предыдущие
              </Button>
              <span className="px-1 tabular-nums">Обзор {page}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  !graph?.hasNext || page >= MAX_ROOT_PAGE || query.isFetching
                }
                onClick={() => reset(page + 1)}
              >
                Следующие
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => reset(page, focusId)}
          >
            Пересобрать холст
          </Button>
        </div>
      </div>
    </section>
  );
}
