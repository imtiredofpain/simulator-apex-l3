import { useState, type ComponentProps, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Inbox,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import useEnum from "@shared/api/hooks/enums/useEnum";
import type { EnumUnit } from "@shared/api/hooks/enums/types";
import { SimplePage } from "@shared/components/SimplePage";
import { Badge } from "@shared/components/ui/badge";
import { Button } from "@shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/components/ui/select";
import { dateTime, ReadState, StatusBadge } from "../details/components";
import { PackLevelLabel } from "@shared/components/PackLevel";
import { CodesFilters } from "../search/CodesFilters";
import { CodesCount } from "../search/CodesCount";
import { activeFilters, advancedKeys, PAGE_SIZES } from "../search/model";
import { useCodesSearch } from "../search/useCodesSearch";
import type { CodesFilters as Filters, CodesScope } from "../search/model";
import { PackCodeRow } from "./PackCodeRow";

function PacksList() {
  const inn = useSelectedInn();
  if (!inn)
    return (
      <SimplePage
        title="Коды маркировки"
        contentComponent={
          <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Выберите организацию, чтобы посмотреть коды маркировки.
          </p>
        }
      />
    );
  return <MarkingCodes key={inn} inn={inn} />;
}

function EmbeddedCodes({ headerAction, contentComponent }: ComponentProps<typeof SimplePage>) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">{headerAction}</div>
      {contentComponent}
    </div>
  );
}

type MarkingCodesProps = CodesScope & {
  inn: string;
  canViewPackages?: boolean;
  renderExportButton?: (filters: Filters) => ReactNode;
};

export function MarkingCodes({
  inn, packageId, jobId, canViewPackages = false, renderExportButton,
}: MarkingCodesProps) {
  const inJob = jobId !== undefined;
  const Page = inJob || packageId !== undefined ? EmbeddedCodes : SimplePage;
  const search = useCodesSearch(inn, { packageId, jobId });
  const { state, query, waiting, error } = search;
  const [advanced, setAdvanced] = useState(
    () => activeFilters(state.filters, advancedKeys(inJob)) > 0,
  );
  const [revision, setRevision] = useState(0);
  const statusQuery = useEnum<EnumUnit<{ color: string }>>({
    name: "pack-status",
  });
  const productionQuery = useEnum<EnumUnit<{ color: string }>>({
    name: "production-pack-status",
  });
  const levelQuery = useEnum<EnumUnit>({ name: "package-levels" });
  const statuses = statusQuery.data?.data;
  const productionStatuses = productionQuery.data?.data;
  const levels = levelQuery.data?.data;
  const items = query.data?.items ?? [];
  const busy = waiting || query.isFetching;
  const from = (state.page - 1) * state.size + 1;
  const refresh = () => {
    setRevision((value) => value + 1);
    void query.refetch();
  };
  const sortable = (
    name: string,
    key: "createdAt" | "status" | "packageLevel",
  ) => (
    <th
      className="whitespace-nowrap px-4 py-3 font-medium"
      aria-sort={
        state.sortBy === key
          ? state.sortDesc
            ? "descending"
            : "ascending"
          : "none"
      }
    >
      <button
        className="inline-flex items-center gap-1.5 text-left hover:text-foreground"
        type="button"
        onClick={() => search.sort(key)}
      >
        {name}
        {state.sortBy === key ? (
          state.sortDesc ? (
            <ArrowDown className="size-3.5" />
          ) : (
            <ArrowUp className="size-3.5" />
          )
        ) : (
          <ArrowUpDown className="size-3.5 opacity-50" />
        )}
      </button>
    </th>
  );
  return (
    <Page
      title="Коды маркировки"
      headerAction={
        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <span className="text-xs text-muted-foreground">ИНН {inn}</span>
          {renderExportButton?.(state.filters)}
          <Button variant="outline" size="sm" disabled={busy || Boolean(error)} onClick={refresh}>
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
            <span className={inJob ? "max-sm:sr-only" : undefined}>Обновить</span>
          </Button>
        </div>
      }
      contentComponent={
        <div className="min-w-0 space-y-4">
          <CodesFilters
            scopedToPackage={packageId !== undefined}
            scopedToJob={inJob}
            filters={state.filters}
            update={search.update}
            reset={search.reset}
            statuses={statuses}
            productionStatuses={productionStatuses}
            levels={levels}
            enumsLoading={
              statusQuery.isPending ||
              productionQuery.isPending ||
              levelQuery.isPending
            }
            advanced={advanced}
            setAdvanced={setAdvanced}
          />
          {(statusQuery.isError ||
            productionQuery.isError ||
            levelQuery.isError) && (
            <p
              role="status"
              className="text-sm text-amber-600 dark:text-amber-400"
            >
              Часть справочников недоступна. В таблице показаны значения
              статусов из API.
              <Button
                variant="link"
                size="sm"
                onClick={() => {
                  void statusQuery.refetch();
                  void productionQuery.refetch();
                  void levelQuery.refetch();
                }}
              >
                Загрузить справочники повторно
              </Button>
            </p>
          )}
          <section
            className="app-surface min-w-0 overflow-hidden"
            aria-label="Список кодов маркировки"
            aria-busy={busy}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                Коды
                {query.data && !waiting && !error && (
                  <Badge variant="secondary">{items.length} на странице</Badge>
                )}
              </h2>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Нажмите на код, чтобы открыть карточку в новой вкладке
              </span>
            </div>
            {error ? (
              <div
                role="alert"
                className="p-8 text-center text-sm text-destructive"
              >
                {error}
              </div>
            ) : waiting ? (
              <div
                role="status"
                className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground"
              >
                <Loader2 className="size-5 animate-spin" />
                Применяем фильтры…
              </div>
            ) : (
              <ReadState query={query}>
                {items.length ? (
                  <div className="w-full overflow-x-auto">
                    <table className={`codes-table w-full ${inJob ? "min-w-[810px]" : "min-w-[1010px]"} [&_td:not(:first-child)]:px-2.5 [&_th:not(:first-child)]:px-2.5 text-left text-sm`}>
                      <thead className="border-b border-border/60 bg-muted/20 text-xs text-muted-foreground">
                        <tr>
                          <th className="min-w-60 px-5 py-3 font-medium">
                            Код маркировки / ID
                          </th>
                          <th className="px-4 py-3 font-medium">GTIN / SN</th>
                          {sortable("Уровень", "packageLevel")}
                          {sortable("Статус L4", "status")}
                          <th className="px-4 py-3 font-medium">
                            Производство
                          </th>
                          <th className="px-4 py-3 font-medium">Партия</th>
                          {!inJob && (
                            <>
                              <th className="px-4 py-3 font-medium">Произведён</th>
                              <th className="px-4 py-3 font-medium">Годен до</th>
                            </>
                          )}
                          {sortable("Создан", "createdAt")}
                        </tr>
                      </thead>
                      <tbody className="reveal-data divide-y divide-border/70">
                        {items.map((pack) => (
                          <PackCodeRow
                            key={pack.id}
                            pack={pack}
                            inJob={inJob}
                            canViewPackages={canViewPackages}
                          >
                            <td data-label="GTIN / SN" className="px-4 py-4 font-mono text-xs">
                              <p>{pack.code?.gtin || "—"}</p>
                              <p className="mt-1 text-muted-foreground">
                                {pack.code?.sn || "—"}
                              </p>
                            </td>
                            <td data-label="Уровень" className="px-4 py-4">
                              <PackLevelLabel
                                level={pack.packageLevel}
                                title={levels?.[String(pack.packageLevel)]?.description}
                              >
                                {levels?.[String(pack.packageLevel)]?.name}
                              </PackLevelLabel>
                            </td>
                            <td data-label="Статус L4" className="px-4 py-4">
                              <StatusBadge
                                value={pack.status}
                                values={statuses}
                              />
                            </td>
                            <td data-label="Производство" className="px-4 py-4">
                              <StatusBadge
                                value={pack.productionStatus}
                                values={productionStatuses}
                              />
                            </td>
                            <td data-label="Партия" className="max-w-40 break-words px-4 py-4 text-xs">
                              {pack.code?.lotNumber || "—"}
                            </td>
                            {!inJob && (
                              <>
                                <td data-label="Произведён" className="px-4 py-4 text-xs text-muted-foreground">
                                  {dateTime(pack.code?.productionTime)}
                                </td>
                                <td data-label="Годен до" className="px-4 py-4 text-xs text-muted-foreground">
                                  {dateTime(pack.code?.expirationTime)}
                                </td>
                              </>
                            )}
                            <td data-label="Создан" className="px-4 py-4 text-xs text-muted-foreground">
                              {dateTime(pack.createdAt)}
                            </td>
                          </PackCodeRow>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-6 text-center">
                    <Inbox className="size-8 text-muted-foreground/60" />
                    <p className="text-sm font-medium">
                      Коды маркировки не найдены
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {inJob
                        ? "Для этого задания нет кодов с выбранными параметрами."
                        : "Измените фильтры или выберите другую организацию."}
                    </p>
                  </div>
                )}
              </ReadState>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-5 py-3">
              <CodesCount
                key={`${inn}:${search.countParams}:${revision}`}
                inn={inn}
                params={search.countParams}
                disabled={waiting || Boolean(error)}
              />
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="text-xs text-muted-foreground">
                  {query.data && !error && !waiting && items.length > 0
                    ? `${from.toLocaleString("ru-RU")}–${(from + items.length - 1).toLocaleString("ru-RU")}`
                    : ""}
                </span>
                <Select value={String(state.size)} onValueChange={search.size}>
                  <SelectTrigger
                    className="w-24"
                    aria-label="Кодов на странице"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZES.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={state.page <= 1 || busy || Boolean(error)}
                  onClick={() => search.page(state.page - 1)}
                >
                  Назад
                </Button>
                <span className="min-w-5 text-center tabular-nums">
                  {state.page.toLocaleString("ru-RU")}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={
                    !query.data?.hasNext ||
                    busy ||
                    query.isError ||
                    Boolean(error)
                  }
                  onClick={() => search.page(state.page + 1)}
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

export default PacksList;
