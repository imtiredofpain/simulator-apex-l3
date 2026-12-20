import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Inbox,
  Loader2,
  RefreshCw,
  ScanLine,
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
import { packLevel } from "../graph/model";
import { CodesFilters } from "../search/CodesFilters";
import { CodesCount } from "../search/CodesCount";
import { activeFilters, ADVANCED_KEYS, PAGE_SIZES } from "../search/model";
import { useCodesSearch } from "../search/useCodesSearch";
import { PackDetailsLink } from "./PackDetailsLink";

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

function MarkingCodes({ inn }: { inn: string }) {
  const search = useCodesSearch(inn);
  const { state, query, waiting, error } = search;
  const [advanced, setAdvanced] = useState(
    () => activeFilters(state.filters, ADVANCED_KEYS) > 0,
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
    <SimplePage
      title={
        <div className="flex items-center gap-3">
          <span className="rounded-xl border border-primary/20 bg-primary/10 p-2.5 text-primary">
            <ScanLine className="size-5" />
          </span>
          <span>Коды маркировки</span>
        </div>
      }
      contentComponent={
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Коды выбранной организации · ИНН{" "}
              <span className="font-mono">{inn}</span>
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={busy || Boolean(error)}
              onClick={refresh}
            >
              <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
              Обновить
            </Button>
          </div>
          <CodesFilters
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
            className="min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card/60"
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
              <span className="text-xs text-muted-foreground">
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
                    <table className="w-full min-w-[1160px] text-left text-sm">
                      <thead className="border-b border-border/60 bg-muted/20 text-xs text-muted-foreground">
                        <tr>
                          <th className="min-w-64 px-5 py-3 font-medium">
                            Код маркировки / ID
                          </th>
                          <th className="px-4 py-3 font-medium">GTIN / SN</th>
                          {sortable("Уровень", "packageLevel")}
                          {sortable("Статус L4", "status")}
                          <th className="px-4 py-3 font-medium">
                            Производство
                          </th>
                          <th className="px-4 py-3 font-medium">Партия</th>
                          <th className="px-4 py-3 font-medium">Произведён</th>
                          <th className="px-4 py-3 font-medium">Годен до</th>
                          {sortable("Создан", "createdAt")}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {items.map((pack) => (
                          <tr
                            key={pack.id}
                            className="transition-colors hover:bg-muted/20"
                          >
                            <td className="max-w-96 px-5 py-4">
                              <PackDetailsLink
                                packId={pack.id}
                                inn={inn}
                                className="max-w-full justify-start text-left"
                              >
                                <span className="break-all font-mono text-xs font-medium leading-relaxed">
                                  {pack.code?.ic || `Пакет #${pack.id}`}
                                </span>
                              </PackDetailsLink>
                              <div className="mt-1.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                                <span className="font-mono">#{pack.id}</span>
                                {pack.reservedForJobId !== null && (
                                  <span>Задание #{pack.reservedForJobId}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-4 font-mono text-xs">
                              <p>{pack.code?.gtin || "—"}</p>
                              <p className="mt-1 text-muted-foreground">
                                {pack.code?.sn || "—"}
                              </p>
                            </td>
                            <td className="px-4 py-4">
                              <Badge
                                variant="outline"
                                title={
                                  levels?.[String(pack.packageLevel)]
                                    ?.description ||
                                  packLevel(pack.packageLevel).label
                                }
                              >
                                {levels?.[String(pack.packageLevel)]?.name ||
                                  packLevel(pack.packageLevel).name}
                              </Badge>
                            </td>
                            <td className="px-4 py-4">
                              <StatusBadge
                                value={pack.status}
                                values={statuses}
                              />
                            </td>
                            <td className="px-4 py-4">
                              <StatusBadge
                                value={pack.productionStatus}
                                values={productionStatuses}
                              />
                            </td>
                            <td className="max-w-40 break-words px-4 py-4 text-xs">
                              {pack.code?.lotNumber || "—"}
                            </td>
                            <td className="px-4 py-4 text-xs text-muted-foreground">
                              {dateTime(pack.code?.productionTime)}
                            </td>
                            <td className="px-4 py-4 text-xs text-muted-foreground">
                              {dateTime(pack.code?.expirationTime)}
                            </td>
                            <td className="px-4 py-4 text-xs text-muted-foreground">
                              {dateTime(pack.createdAt)}
                            </td>
                          </tr>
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
                      Измените фильтры или выберите другую организацию.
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
