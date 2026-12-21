import { useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  Filter,
  Layers3,
  MousePointerClick,
  RotateCcw,
  Search,
  CalendarRange,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@shared/components/ui/button";
import { Badge } from "@shared/components/ui/badge";
import { Input } from "@shared/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@shared/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/components/ui/select";
import type { AuditLabels } from "../hooks/useAuditLog";
import { emptyFilters, type AuditFilters } from "../model/filters";

function MultiFilter({
  label,
  placeholder = label,
  icon: Icon,
  options,
  value,
  onChange,
}: {
  label: string;
  placeholder?: string;
  icon: LucideIcon;
  options: Map<number, string>;
  value: number[];
  onChange: (value: number[]) => void;
}) {
  const caption =
    value.length === 1 ? (options.get(value[0]) ?? label) : value.length ? label : placeholder;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={label}
          title={caption}
          className="w-full min-w-0 justify-start px-3 font-normal"
        >
          <Icon className="text-muted-foreground" />
          <span className="mr-auto truncate">{caption}</span>
          {value.length > 1 && <Badge variant="secondary">{value.length}</Badge>}
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="w-80 max-w-[92vw] p-0">
        <Command label={label}>
          <CommandInput placeholder={`Поиск · ${label.toLocaleLowerCase("ru")}`} />
          <CommandList className="max-h-60 p-1">
            <CommandEmpty>{options.size ? "Совпадений нет" : "Нет доступных вариантов"}</CommandEmpty>
            {[...options].map(([id, name]) => {
              const checked = value.includes(id);
              return (
                <CommandItem
                  key={id}
                  value={`${name} ${id}`}
                  onSelect={() =>
                    onChange(checked ? value.filter((item) => item !== id) : [...value, id])
                  }
                >
                  <span
                    className={`grid size-4 shrink-0 place-items-center rounded border ${checked ? "bg-primary text-primary-foreground" : "border-input"}`}
                  >
                    {checked && <Check className="size-3!" />}
                  </span>
                  <span className="break-all">{name}</span>
                </CommandItem>
              );
            })}
          </CommandList>
        </Command>
        <div className="flex items-center justify-between border-t px-3 py-1 text-xs text-muted-foreground">
          <span>Выбрано {value.length}</span>
          <Button variant="ghost" size="sm" disabled={!value.length} onClick={() => onChange([])}>
            Очистить
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function AuditLogFilters({
  filters,
  labels,
  onChange,
  error,
}: {
  filters: AuditFilters;
  labels: AuditLabels;
  onChange: (filters: AuditFilters) => void;
  error?: string;
}) {
  const [advanced, setAdvanced] = useState(false);
  const update = <K extends keyof AuditFilters>(key: K, value: AuditFilters[K]) =>
    onChange({ ...filters, [key]: value });
  const period = Boolean(filters.from || filters.to);
  const count = [
    period,
    filters.statusCodes.trim(),
    filters.search.trim(),
    filters.actions.length,
    filters.sections.length,
    filters.organizationIds.length,
    filters.userIds.length,
    filters.success !== "all",
  ].filter(Boolean).length;

  return (
    <section className="app-surface overflow-hidden" aria-label="Фильтры журнала">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Filter className="size-4 text-primary" />
          Фильтры
          {count > 0 && <Badge variant="secondary">{count}</Badge>}
        </h2>
        <div className="flex flex-wrap gap-1">
          <Button
            variant={advanced ? "secondary" : "ghost"}
            size="sm"
            aria-expanded={advanced}
            onClick={() => setAdvanced(!advanced)}
          >
            <CalendarRange /> Период
            {period && <span className="size-1.5 rounded-full bg-primary" />}
          </Button>
          <Button variant="ghost" size="sm" disabled={!count} onClick={() => onChange(emptyFilters)}>
            <RotateCcw /> Сбросить
          </Button>
        </div>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative min-w-0 sm:col-span-2">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            type="text"
            aria-label="Поиск по описанию"
            placeholder="Поиск по описанию"
            className="px-9"
            maxLength={200}
            value={filters.search}
            onChange={(e) => update("search", e.target.value)}
          />
          {filters.search && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-0 right-0 size-9"
              aria-label="Очистить поиск"
              onClick={() => update("search", "")}
            >
              <X />
            </Button>
          )}
        </div>
        <MultiFilter
          label="Разделы"
          icon={Layers3}
          options={labels.sections}
          value={filters.sections}
          onChange={(ids) => update("sections", ids)}
        />
        <MultiFilter
          label="Действия"
          icon={MousePointerClick}
          options={labels.actions}
          value={filters.actions}
          onChange={(ids) => update("actions", ids)}
        />
        {labels.users && (
          <MultiFilter
            label="Пользователи"
            icon={Users}
            options={labels.users}
            value={filters.userIds}
            onChange={(ids) => update("userIds", ids)}
          />
        )}
        {labels.organizations && (
          <MultiFilter
            label="Организации"
            placeholder="Все организации"
            icon={Building2}
            options={labels.organizations}
            value={filters.organizationIds}
            onChange={(ids) => update("organizationIds", ids)}
          />
        )}
        <Select
          value={filters.success}
          onValueChange={(v) => update("success", v as AuditFilters["success"])}
        >
          <SelectTrigger
            aria-label="Результат"
            className={!labels.users && !labels.organizations ? "xl:col-span-2" : undefined}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все результаты</SelectItem>
            <SelectItem value="yes">Успешно</SelectItem>
            <SelectItem value="no">Ошибка</SelectItem>
          </SelectContent>
        </Select>
        <Input
          aria-label="Коды результата"
          placeholder="Коды · 200, 403, 500"
          className={!labels.users || !labels.organizations ? "xl:col-span-2" : undefined}
          value={filters.statusCodes}
          onChange={(e) => update("statusCodes", e.target.value)}
        />
      </div>
      {advanced && (
        <div className="reveal grid gap-3 border-t border-border/60 bg-muted/10 p-4 sm:grid-cols-2">
          {(["from", "to"] as const).map((field) => (
            <label key={field} className="grid min-w-0 gap-1.5 text-sm text-muted-foreground">
              {field === "from" ? "Начало периода" : "Конец периода"}
              <Input
                type="datetime-local"
                step={1}
                min="0001-01-01T00:00:00"
                max="9999-12-31T23:59:59"
                value={filters[field]}
                className="min-w-0 text-foreground"
                onChange={(e) => update(field, e.target.value)}
              />
            </label>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="px-4 pb-4 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
