import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import { PageControls, ReadState } from "@features/Packs/details/components";
import type { ApiPagedEnvelope } from "@shared/api/contracts";
import { endpoints } from "@shared/api/endpoints";
import { apiClientInn } from "@shared/api/httpInn";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/components/ui/popover";
import { useDebouncedValue } from "@shared/hooks/useDebouncedValue";

import type { PickerItem } from "../types";

const sources = {
  product: endpoints.products.list,
  template: endpoints.packages.printTemplates,
  units: endpoints.packages.list,
};

type Props = {
  kind: keyof typeof sources;
  label: string;
  placeholder: string;
  selected: PickerItem[];
  onChange: (items: PickerItem[]) => void;
  excludeId?: number;
};

function optionText(item: PickerItem) {
  return [item.name || "#" + item.id, item.gtin, item.isActive === false && "Неактивен"]
    .filter(Boolean)
    .join(" · ");
}

export function PackagePicker({ kind, label, placeholder, selected, onChange, excludeId }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(text.trim(), 350);
  const waiting = search !== text.trim();
  const inn = useSelectedInn();
  const source = sources[kind];
  const multi = kind === "units";
  const params = {
    Page: page,
    Size: 25,
    ...(kind === "template"
      ? { IsActive: true, Search: search || undefined }
      : { SearchQuery: search || undefined }),
    ...(multi && { PackageLevels: [10] }),
  };
  const query = useQuery({
    queryKey: [...source.__tags, inn, "picker", params],
    queryFn: async ({ signal }) => {
      const { data } = await apiClientInn.get<ApiPagedEnvelope<PickerItem[]>>(source.url({}, params), {
        signal,
      });
      return data;
    },
    enabled: open && !waiting && !!inn,
    staleTime: 30_000,
  });
  const items =
    query.data?.data.filter((item) => item.id !== excludeId && item.isActive !== false) ?? [];
  const pagination = query.data?.pagination;
  const toggle = (item: PickerItem, checked: boolean) => {
    if (multi) {
      onChange(checked ? selected.filter((current) => current.id !== item.id) : [...selected, item]);
    } else {
      onChange([item]);
      setOpen(false);
    }
  };

  return (
    <div className="min-w-0">
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setText("");
          setPage(1);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            aria-label={label}
            variant="outline"
            className="w-full justify-between px-3 font-normal"
          >
            <span className="truncate">
              {multi && selected.length
                ? "Выбрано упаковок: " + selected.length
                : selected.length
                  ? optionText(selected[0])
                  : placeholder}
            </span>
            <ChevronsUpDown className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          collisionPadding={12}
          className="w-[max(21rem,var(--radix-popover-trigger-width))] max-w-[92vw] space-y-2 p-2"
        >
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              className="pl-9"
              aria-label={"Поиск · " + label}
              placeholder="Поиск…"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setPage(1);
              }}
            />
          </div>
          {!!selected.length && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start text-muted-foreground"
              onClick={() => {
                onChange([]);
                setOpen(false);
              }}
            >
              <X />
              {kind === "template" ? "Не задан" : "Очистить выбор"}
            </Button>
          )}
          {waiting ? (
            <p className="p-3 text-sm text-muted-foreground">Поиск…</p>
          ) : (
            <ReadState query={query}>
              <div className="max-h-60 overflow-y-auto">
                {!items.length && (
                  <p className="p-3 text-sm text-muted-foreground">Ничего не найдено</p>
                )}
                {items.map((item) => {
                  const checked = selected.some((value) => value.id === item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={checked}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm break-words hover:bg-muted focus-visible:bg-muted aria-pressed:bg-muted"
                      onClick={() => toggle(item, checked)}
                    >
                      <span className="min-w-0">{optionText(item)}</span>
                      {checked && <Check className="size-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              {pagination && pagination.pages > 1 && (
                <PageControls
                  page={page}
                  total={pagination.total}
                  hasNext={page < pagination.pages}
                  busy={query.isFetching}
                  onChange={setPage}
                />
              )}
            </ReadState>
          )}
        </PopoverContent>
      </Popover>
      {multi && !!selected.length && (
        <div className="mt-2 flex flex-wrap gap-1">
          {selected.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={"Убрать " + item.name}
              className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs hover:text-destructive"
              onClick={() => toggle(item, true)}
            >
              <span className="truncate">{item.name}</span>
              <X className="size-3 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
