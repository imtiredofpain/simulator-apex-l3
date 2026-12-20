import { useId } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calculator, Loader2 } from "lucide-react";
import getAxios from "@shared/api/http";
import type { ApiEnvelope } from "@shared/api/contracts";
import { Button } from "@shared/components/ui/button";

export function CodesCount({
  inn,
  params,
  disabled,
}: {
  inn: string;
  params: string;
  disabled: boolean;
}) {
  const id = useId();
  const query = useQuery({
    queryKey: ["marking-codes-count", inn, params, id],
    queryFn: async ({ signal }) => {
      const { data } = await getAxios().get<ApiEnvelope<{ count: number }>>(
        "v2/packs/count",
        {
          signal,
          headers: { Inn: inn },
          params: new URLSearchParams(params),
          timeout: 90000,
        },
      );
      return data.data.count;
    },
    enabled: false,
    retry: false,
    gcTime: 0,
  });
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span
        role="status"
        className={query.isError ? "text-destructive" : "text-muted-foreground"}
      >
        {query.isFetching
          ? "Считаем количество…"
          : query.isError
            ? "Не удалось посчитать"
            : query.data !== undefined
              ? `Найдено: ${query.data.toLocaleString("ru-RU")}`
              : "Общее количество не рассчитано"}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={disabled || query.isFetching}
        onClick={() => void query.refetch()}
      >
        {query.isFetching ? (
          <Loader2 className="animate-spin" />
        ) : (
          <Calculator />
        )}
        {query.isError ? "Повторить подсчёт" : "Посчитать"}
      </Button>
    </div>
  );
}
