import { useState } from "react";
import { Box, ScanLine } from "lucide-react";
import useEnum from "@shared/api/hooks/enums/useEnum";
import type { EnumUnit } from "@shared/api/hooks/enums/types";
import { Badge } from "@shared/components/ui/badge";
import { packLevel } from "../graph/model";
import { PackDetailsLink } from "../ui/PackDetailsLink";
import { PageControls, ReadState, StatusBadge } from "./components";
import { usePackChildren } from "./queries";
import type { PackContext } from "./types";

export function PackChildren({
  context,
  total,
}: {
  context: PackContext;
  total: number;
}) {
  const [page, setPage] = useState(1);
  const query = usePackChildren(context, page);
  const { data: { data: statuses } = {} } = useEnum<
    EnumUnit<{ color: string }>
  >({ name: "pack-status" });
  const items = query.data?.items ?? [];
  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card/60">
      <div className="border-b border-border/60 px-5 py-4">
        <h2 className="font-semibold">Состав упаковки</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Непосредственно вложенные пакеты. Кнопка у кода открывает полную
          карточку.
        </p>
      </div>
      <ReadState query={query} empty={!items.length}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border/60 bg-muted/20 text-xs text-muted-foreground">
              <tr>
                {["Пакет / код", "Уровень", "Статус", "GTIN", "Партия"].map(
                  (name) => (
                    <th
                      key={name}
                      className="whitespace-nowrap px-5 py-3 font-medium"
                    >
                      {name}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {items.map((pack) => (
                <tr
                  key={pack.id}
                  className="transition-colors hover:bg-muted/20"
                >
                  <td className="max-w-sm px-5 py-4">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 text-primary">
                        {packLevel(pack.packageLevel).name === "UNIT" ? (
                          <ScanLine className="size-4" />
                        ) : (
                          <Box className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <PackDetailsLink
                          packId={pack.id}
                          inn={context.inn}
                          className="max-w-full justify-start text-left"
                        >
                          <span className="break-all font-mono text-xs">
                            {pack.code?.ic || `Пакет #${pack.id}`}
                          </span>
                        </PackDetailsLink>
                        <p className="mt-1 text-xs text-muted-foreground">
                          #{pack.id} · Упаковка #{pack.packageId}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant="outline">
                      {packLevel(pack.packageLevel).name}
                    </Badge>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge value={pack.status} values={statuses} />
                  </td>
                  <td className="px-5 py-4 font-mono text-xs">
                    {pack.code?.gtin || "—"}
                  </td>
                  <td className="px-5 py-4">{pack.code?.lotNumber || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ReadState>
      <PageControls
        page={page}
        total={total}
        hasNext={query.data?.hasNext ?? false}
        busy={query.isFetching}
        onChange={setPage}
      />
    </section>
  );
}
