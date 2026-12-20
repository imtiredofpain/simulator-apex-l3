import { useId } from "react";
import {
  ChevronDown,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { Badge } from "@shared/components/ui/badge";
import { Checkbox } from "@shared/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@shared/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/components/ui/select";
import type { EnumsUnits } from "@shared/api/hooks/enums/types";
import { activeFilters, ADVANCED_KEYS } from "./model";
import type { CodesFilters as Filters, TriState } from "./model";

function EnumFilter({
  label,
  values,
  selected,
  onChange,
  loading,
}: {
  label: string;
  values?: EnumsUnits;
  selected: string[];
  onChange: (value: string[]) => void;
  loading?: boolean;
}) {
  const id = useId();
  const entries = Object.entries(values ?? {}).filter(([key]) =>
    /^\d+$/.test(key),
  );
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between font-normal"
          aria-label={label}
        >
          <span className="truncate">{label}</span>
          <span className="flex items-center gap-2">
            {selected.length > 0 && (
              <Badge variant="secondary">{selected.length}</Badge>
            )}
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-w-[92vw] p-2" align="start">
        <div className="flex items-center justify-between border-b border-border px-2 pb-2 text-xs">
          <span className="font-semibold">{label}</span>
          <div className="flex gap-2">
            <button
              type="button"
              className="text-primary hover:underline"
              disabled={!entries.length}
              onClick={() => onChange(entries.map(([key]) => key))}
            >
              Все
            </button>
            <button
              type="button"
              className="text-muted-foreground hover:underline"
              onClick={() => onChange([])}
            >
              Очистить
            </button>
          </div>
        </div>
        <div className="max-h-72 overflow-y-auto pt-1">
          {!entries.length && (
            <p className="p-3 text-sm text-muted-foreground">
              {loading ? "Загрузка справочника…" : "Справочник недоступен"}
            </p>
          )}
          {entries.map(([key, value]) => (
            <label
              key={key}
              htmlFor={`${id}:${key}`}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm hover:bg-muted/50"
            >
              <Checkbox
                id={`${id}:${key}`}
                checked={selected.includes(key)}
                onCheckedChange={(checked) =>
                  onChange(
                    checked
                      ? [...selected, key]
                      : selected.filter((item) => item !== key),
                  )
                }
              />
              <span>{value.description || value.name || key}</span>
            </label>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Choice({
  label,
  value,
  onChange,
  yes,
  no,
}: {
  label: string;
  value: TriState;
  onChange: (value: TriState) => void;
  yes: string;
  no: string;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <Select
        value={value}
        onValueChange={(next) => onChange(next as TriState)}
      >
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Все</SelectItem>
          <SelectItem value="true">{yes}</SelectItem>
          <SelectItem value="false">{no}</SelectItem>
        </SelectContent>
      </Select>
    </label>
  );
}

export function CodesFilters({
  filters,
  update,
  reset,
  statuses,
  productionStatuses,
  levels,
  enumsLoading,
  advanced,
  setAdvanced,
}: {
  filters: Filters;
  update: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  reset: () => void;
  statuses?: EnumsUnits;
  productionStatuses?: EnumsUnits;
  levels?: EnumsUnits;
  enumsLoading: boolean;
  advanced: boolean;
  setAdvanced: (value: boolean) => void;
}) {
  const count = activeFilters(filters);
  const advancedCount = activeFilters(filters, ADVANCED_KEYS);
  return (
    <section
      className="overflow-hidden rounded-2xl border border-border/70 bg-card/60"
      aria-label="Фильтры кодов маркировки"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Filter className="size-4 text-primary" />
          Фильтры{count > 0 && <Badge variant="secondary">{count}</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={advanced ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setAdvanced(!advanced)}
            aria-expanded={advanced}
            aria-controls="codes-advanced-filters"
          >
            <SlidersHorizontal />
            Дополнительные
            {advancedCount > 0 && (
              <Badge variant="outline">{advancedCount}</Badge>
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={count === 0}
            onClick={reset}
          >
            <RotateCcw />
            Сбросить
          </Button>
        </div>
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_repeat(3,minmax(160px,1fr))]">
        <label className="relative">
          <span className="sr-only">Код маркировки (IC)</span>
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={filters.ic}
            onChange={(event) => update("ic", event.target.value)}
            placeholder="Поиск по коду маркировки (IC)"
            className="pl-9"
          />
        </label>
        <EnumFilter
          label="Статус производства"
          values={productionStatuses}
          selected={filters.productionStatuses}
          onChange={(value) => update("productionStatuses", value)}
          loading={enumsLoading}
        />
        <EnumFilter
          label="Статус L4"
          values={statuses}
          selected={filters.statuses}
          onChange={(value) => update("statuses", value)}
          loading={enumsLoading}
        />
        <EnumFilter
          label="Уровень упаковки"
          values={levels}
          selected={filters.packageLevels}
          onChange={(value) => update("packageLevels", value)}
          loading={enumsLoading}
        />
      </div>
      {advanced && (
        <div
          id="codes-advanced-filters"
          className="space-y-5 border-t border-border/60 bg-muted/10 p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                ["gtin", "GTIN", "046…"],
                ["sn", "Серийный номер (SN)", "Серийный номер"],
                ["lotNumber", "Номер партии", "Номер партии"],
              ] as const
            ).map(([key, label, placeholder]) => (
              <label
                key={key}
                className="flex min-w-0 flex-col gap-1.5 text-sm"
              >
                <span className="text-muted-foreground">{label}</span>
                <Input
                  value={filters[key]}
                  onChange={(event) => update(key, event.target.value)}
                  placeholder={placeholder}
                />
              </label>
            ))}
            <Choice
              label="Ошибки"
              value={filters.hasError}
              onChange={(value) => update("hasError", value)}
              yes="С ошибками"
              no="Без ошибок"
            />
            <Choice
              label="Резерв задания"
              value={filters.isReserved}
              onChange={(value) => update("isReserved", value)}
              yes="Зарезервирован"
              no="Не зарезервирован"
            />
            {(
              [
                ["jobId", "ID задания"],
                ["packageId", "ID шаблона упаковки"],
                ["parentId", "ID родительского пакета"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex min-w-0 flex-col gap-1.5 text-sm"
              >
                <span className="text-muted-foreground">{label}</span>
                <Input
                  value={filters[key]}
                  inputMode="numeric"
                  onChange={(event) => update(key, event.target.value)}
                  placeholder="Все"
                />
              </label>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(
              [
                ["createdFrom", "createdTo", "Дата создания"],
                ["productionDateFrom", "productionDateTo", "Дата производства"],
              ] as const
            ).map(([from, to, legend]) => (
              <fieldset key={from} className="min-w-0">
                <legend className="mb-1.5 text-sm text-muted-foreground">
                  {legend}
                </legend>
                <div className="grid min-w-0 grid-cols-2 gap-2">
                  <Input
                    type="date"
                    aria-label={`${legend}: с`}
                    min="0001-01-01"
                    max="9999-12-31"
                    value={filters[from]}
                    onChange={(event) => update(from, event.target.value)}
                    className="min-w-0"
                  />
                  <Input
                    type="date"
                    aria-label={`${legend}: по`}
                    min="0001-01-01"
                    max="9999-12-31"
                    value={filters[to]}
                    onChange={(event) => update(to, event.target.value)}
                    className="min-w-0"
                  />
                </div>
              </fieldset>
            ))}
            <label className="flex min-w-0 flex-col gap-1.5 text-sm">
              <span className="text-muted-foreground">Срок годности до</span>
              <Input
                type="date"
                min="0001-01-01"
                max="9999-12-31"
                value={filters.expirationBefore}
                onChange={(event) =>
                  update("expirationBefore", event.target.value)
                }
              />
            </label>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={filters.isRootOnly}
              onCheckedChange={(checked) =>
                update("isRootOnly", checked === true)
              }
            />
            Только корневые пакеты — без родителя
          </label>
        </div>
      )}
    </section>
  );
}
