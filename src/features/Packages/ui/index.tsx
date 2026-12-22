import "./packages.css";
import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Inbox, Layers3, Loader2, Plus, RefreshCw, RotateCcw, Search } from "lucide-react";
import { ReadState } from "@features/Packs/details/components";
import { EnumFilter } from "@features/Packs/search/CodesFilters";
import type { ProductDto } from "@features/Products/types";
import { endpoints } from "@shared/api/endpoints";
import { apiClientInn } from "@shared/api/httpInn";
import type { ApiPagedEnvelope } from "@shared/api/contracts";
import type { EnumUnit } from "@shared/api/hooks/enums/types";
import useEnum from "@shared/api/hooks/enums/useEnum";
import { PackLevelLabel } from "@shared/components/PackLevel";
import { SimplePage } from "@shared/components/SimplePage";
import { Button } from "@shared/components/ui/button";
import { Input } from "@shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/components/ui/select";
import { PATHS } from "@shared/config/pathRoute";
import { useDebouncedValue } from "@shared/hooks/useDebouncedValue";
import { packageSearch, PAGE_SIZES, updatePackageSearch } from "../models/search";
import type { PackageDtoAdvanced } from "../types";
import { PackageAccess, type PackageRights } from "./PackageAccess";
import { PackagePicker } from "./PackagePicker";

function PackagesList({ rights, inn }: { rights: PackageRights; inn: string }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const back = { listSearch: location.search };
  const filters = useMemo(() => packageSearch(params), [params]);
  const settled = useDebouncedValue(filters.SearchQuery, 400);
  const waiting = filters.SearchQuery !== settled;
  const { Page, Size, PackageLevels, ProductId, IsEnabledBuffer } = filters;
  const levels = useEnum<EnumUnit>({ name: "package-levels" });
  const product = useQuery({
    queryKey: [...endpoints.products.byId.__tags, inn, ProductId],
    queryFn: () =>
      endpoints.products.byId.call<ProductDto>(apiClientInn, { params: { id: ProductId } }),
    enabled: rights.products && !!ProductId,
  });
  const list = endpoints.packages.list;
  const query = useQuery({
    queryKey: [...list.__tags, inn, filters],
    queryFn: async ({ signal }) => {
      const { data } = await apiClientInn.get<ApiPagedEnvelope<PackageDtoAdvanced[]>>(
        list.url({}, filters),
        { signal },
      );
      return data;
    },
    enabled: !waiting,
  });
  const pagination = query.data?.pagination;
  const pages = Math.max(1, pagination?.pages ?? 1);
  const rows = query.data?.data ?? [];
  const count = [
    filters.SearchQuery,
    PackageLevels.length,
    ProductId,
    IsEnabledBuffer !== undefined,
  ].filter(Boolean).length;
  const busy = waiting || query.isFetching;
  const change = (key: string, value: string | string[]) =>
    setParams((previous) => updatePackageSearch(previous, key, value), { replace: true });

  useEffect(() => {
    if (pagination && Page > pages) {
      setParams((previous) => updatePackageSearch(previous, "page", String(pages)), { replace: true });
    }
  }, [pagination, Page, pages, setParams]);

  return (
    <SimplePage
      title="Упаковки"
      headerAction={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={busy} onClick={() => void query.refetch()}>
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
            Обновить
          </Button>
          {rights.manage && (
            <Button asChild size="sm" variant="submit">
              <Link to={PATHS.packages.create} state={back}>
                <Plus />
                Создать упаковку
              </Link>
            </Button>
          )}
        </div>
      }
      contentComponent={
        <div className="min-w-0 space-y-4">
          <section
            aria-label="Фильтры упаковок"
            className="app-surface flex flex-wrap items-center gap-3 p-4"
          >
            <div className="relative min-w-0 flex-[2_1_15rem]">
              <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Поиск упаковок"
                className="pl-9"
                placeholder="Поиск упаковок…"
                value={params.get("q") || ""}
                onChange={(event) => change("q", event.target.value)}
              />
            </div>
            <div className="min-w-0 flex-[1_1_12rem]">
              <EnumFilter
                icon={Layers3}
                showLevels
                label="Уровень упаковки"
                values={levels.data?.data}
                loading={levels.isPending}
                selected={PackageLevels.map(String)}
                onChange={(items) => change("level", items)}
              />
            </div>
            {rights.products && (
              <div className="min-w-0 flex-[1_1_12rem]">
                <PackagePicker
                  kind="product"
                  label="Продукт"
                  placeholder="Все продукты"
                  selected={
                    ProductId
                      ? [product.data?.data ?? { id: ProductId, name: "Продукт №" + ProductId }]
                      : []
                  }
                  onChange={(items) => change("product", items[0] ? String(items[0].id) : "")}
                />
              </div>
            )}
            <Select
              value={IsEnabledBuffer === undefined ? "all" : String(IsEnabledBuffer)}
              onValueChange={(value) => change("buffer", value === "all" ? "" : value)}
            >
              <SelectTrigger aria-label="Буфер" className="min-w-0 flex-[1_1_10rem]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Любой буфер</SelectItem>
                <SelectItem value="true">С буфером</SelectItem>
                <SelectItem value="false">Без буфера</SelectItem>
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="ghost"
              disabled={!count}
              onClick={() => setParams({ size: String(Size) }, { replace: true })}
            >
              <RotateCcw />
              Сбросить{count ? " · " + count : ""}
            </Button>
          </section>
          <section aria-label="Список упаковок" className="app-surface min-w-0 overflow-hidden">
            {waiting ? (
              <div
                role="status"
                className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground"
              >
                <Loader2 className="size-4 animate-spin" />
                Поиск…
              </div>
            ) : (
              <ReadState query={query}>
                {rows.length ? (
                  <div className="package-results results-ready overflow-x-auto">
                    <table className="w-full min-w-[690px] text-left text-sm">
                      <thead className="bg-muted/40 text-xs text-muted-foreground">
                        <tr>
                          {["ID", "Уровень", "Наименование", "Продукт", "Буфер"].map((label) => (
                            <th key={label} className="px-5 py-3.5 font-medium">
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {rows.map((item) => {
                          const level = levels.data?.data[item.packageLevel];
                          const product = item.product;
                          const productId = product?.id ?? item.productId;
                          const name = product ? (
                            <>
                              {product.name}
                              <span className="mt-1 block text-xs text-muted-foreground tabular-nums">
                                {product.gtin}
                              </span>
                            </>
                          ) : productId ? (
                            "№" + productId
                          ) : (
                            "—"
                          );
                          return (
                            <tr key={item.id} className="transition-colors hover:bg-muted/30">
                              <td
                                data-label="ID"
                                className="w-16 px-5 py-4 text-muted-foreground tabular-nums"
                              >
                                {item.id}
                              </td>
                              <td className="w-36 px-5 py-4">
                                <PackLevelLabel level={item.packageLevel} title={level?.description}>
                                  {level?.name}
                                </PackLevelLabel>
                              </td>
                              <td className="max-w-72 px-5 py-4 [overflow-wrap:anywhere]">
                                <Link
                                  className="font-medium underline-offset-4 hover:underline"
                                  state={back}
                                  to={PATHS.packages.byId(item.id)}
                                >
                                  {item.name}
                                </Link>
                                {item.gtin && (
                                  <span className="mt-1 block text-xs text-muted-foreground tabular-nums">
                                    {item.gtin}
                                  </span>
                                )}
                              </td>
                              <td
                                data-label="Продукт"
                                className="max-w-72 px-5 py-4 [overflow-wrap:anywhere]"
                              >
                                {rights.products && productId ? (
                                  <Link
                                    className="underline-offset-4 hover:underline"
                                    to={PATHS.products.byId(productId)}
                                  >
                                    {name}
                                  </Link>
                                ) : (
                                  name
                                )}
                              </td>
                              <td data-label="Буфер" className="w-32 px-5 py-4">
                                <span className="inline-flex items-center gap-2 text-xs">
                                  <span
                                    className={
                                      item.useBuffer
                                        ? "size-2 rounded-full bg-emerald-500"
                                        : "size-2 rounded-full bg-muted-foreground/40"
                                    }
                                  />
                                  {item.useBuffer ? "Да" : "Нет"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-center text-sm">
                    <Inbox className="size-8 text-muted-foreground/60" />
                    <p>{count ? "По этим фильтрам упаковок не найдено" : "Упаковок пока нет"}</p>
                  </div>
                )}
                {pagination && (
                  <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-5 py-3 text-sm">
                    <span className="text-muted-foreground">
                      Всего упаковок: {pagination.total.toLocaleString("ru-RU")}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <Select value={String(Size)} onValueChange={(size) => change("size", size)}>
                        <SelectTrigger className="w-20" aria-label="Упаковок на странице">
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
                        size="sm"
                        variant="outline"
                        disabled={busy || Page <= 1}
                        onClick={() => change("page", String(Page - 1))}
                      >
                        Назад
                      </Button>
                      <span className="tabular-nums">
                        {Page} из {pages}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || Page >= pages}
                        onClick={() => change("page", String(Page + 1))}
                      >
                        Далее
                      </Button>
                    </div>
                  </footer>
                )}
              </ReadState>
            )}
          </section>
        </div>
      }
    />
  );
}

export default function PackagesPage() {
  return <PackageAccess>{(rights, inn) => <PackagesList rights={rights} inn={inn} />}</PackageAccess>;
}
