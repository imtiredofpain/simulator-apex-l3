import { ResultsPending } from '../ResultsPending';
import { PageHeading } from '../PageHeading';
import { Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader } from '../ui/card';
import SearchInput from '../Sidebar/ui/SearchInput';
import { SimleTable } from '../SimpleTable/Index';
import type { ColumnDefExt, VirtualTableProps } from '@mrdn/app-common';
import { type LevenshteinOptions, type SearchStrategy } from './Strategy';
import { localSearch } from './localSearch';
import { defautConfigSearch } from './defautConfigSearch';

interface EntityListProps<T> {
  title: string | React.ReactNode;
  data: T[];
  columns: ColumnDefExt<T, unknown>[];
  isLoading: boolean;

  onCreate?: () => void;
  actionComponent?: React.ReactNode;
  hiddenCreate?: boolean;
  hiddenColumns?: VirtualTableProps<T>['columnVisibility'];
  renderEmpty?: VirtualTableProps<T>['renderEmpty'];
  footerToolbar?: React.ReactNode;

  search?: {
    has?: boolean;
    placeholder?: string;
    value?: string;
    onChange?: (value: string) => void;
    disabled?: boolean;
    delay?: number;
    local?: false | {
      keys: Array<keyof T>;
      strategies?: (
        | SearchStrategy<LevenshteinOptions>
        | SearchStrategy<unknown>
      )[];
      threshold?: number;
    };
  };
}

export function EntityList<T>({
  title,
  data,
  columns,
  isLoading,
  onCreate,
  actionComponent,
  hiddenCreate = false,
  hiddenColumns,
  renderEmpty,
  footerToolbar,
  search,
}: EntityListProps<T>) {
  const { has = true, local } = {
    ...defautConfigSearch<T>(Object.keys(data?.[0] || {}) as (keyof T)[]),
    ...search,
  };

  const [internalQuery, setInternalQuery] = useState('');
  const query = search?.value ?? internalQuery;
  const setQuery = search?.onChange ?? setInternalQuery;
  const panelRef = useRef<HTMLDivElement>(null);
  const [heightPx, setHeightPx] = useState(400);

  const rows = useMemo(() => {
    try {
      if (!has || !query || !local) {
        return data;
      }

      const filtered = localSearch(data, query, {
        keys: local.keys,
        strategies: local.strategies as SearchStrategy<unknown>[],
        threshold: local.threshold ?? 2,
      });
      return filtered;
    } catch (error) {
      console.error(error);
      return data;
    }
  }, [local, has, query, data]);

  useEffect(() => {
    if (!panelRef.current) return;

    const el = panelRef.current;

    // если нет ResizeObserver (старый браузер) — просто выходим
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      const nextHeight = Math.round(entry.contentRect.height);

      setHeightPx((prev) => (prev === nextHeight ? prev : nextHeight));
    });

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [isLoading]);

  return (
    <Card className="page-frame flex h-full min-w-0 flex-1 flex-col gap-0 border-0 bg-transparent shadow-none">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 p-0 pb-5">
        <PageHeading>{title}</PageHeading>

        <div className="flex min-w-0 flex-wrap items-center gap-3 max-sm:w-full sm:justify-end">
          {has && (
            <SearchInput
              placeholder={search?.placeholder ?? 'Поиск...'}
              value={query}
              onChange={setQuery}
              onPaste={(v) => {
                setQuery(v.replaceAll(/\s+/g, ' ').trim());
              }}
              disabled={search?.disabled}
              delay={search?.delay ?? 800}
              className="sm:w-[300px]! sm:max-w-[320px]!"
            />
          )}
          {!hiddenCreate && onCreate && (
            <Button onClick={onCreate} variant="submit">
              <Plus />Создать
            </Button>
          )}
        </div>
      </CardHeader>

      {actionComponent && (
        <div className="pb-4 flex flex-wrap items-center gap-2">
          {actionComponent}
        </div>
      )}

      <CardContent className="page-content min-h-64 flex-1 p-0" ref={panelRef}>
        {isLoading && !rows.length ? <ResultsPending /> : (
          <div className="results-ready h-full">
            <SimleTable
              key={query || 'default'}
              rows={rows}
              columns={columns}
              isLoading={isLoading}
              hiddenColumns={hiddenColumns}
              valueSearch={query}
              renderEmpty={renderEmpty}
              heightPx={heightPx}
              footerToolbar={footerToolbar}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
