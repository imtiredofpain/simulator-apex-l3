import { useState } from "react";
import { Field, Panel } from "./TaskInfo";
import { ChevronDown, Hash } from "lucide-react";
import useEnum from "@shared/api/hooks/enums/useEnum";
import type { EnumsUnits, EnumUnit } from "@shared/api/hooks/enums/types";
import { PackLevelLabel } from "@shared/components/PackLevel";
import { packLevel } from "@shared/lib/packLevel";
import type { AdminJobDto } from "../admin/types";
import {
  counterLabels,
  counters,
  enumText,
  inactiveWithoutActivity,
  numberText,
  packageRows,
  levelMetrics,
  type PackageRow,
} from "../models/taskPresentation";

function Metrics({ items }: { items: [string, number][] }) {
  return (
    <dl>
      {items.map(([name, value]) => (
        <Field key={name} label={counterLabels[name] ?? name.replaceAll("_", " ")}>
          {numberText(value)}
        </Field>
      ))}
    </dl>
  );
}

function PackageDetails({ row, methods }: { row: PackageRow; methods?: EnumsUnits }) {
  const meta = row.metadata;
  if (!meta) return null;
  const parts = meta.components ?? [];
  const method = Number(meta.emissionMethod) !== 0 && enumText(methods, meta.emissionMethod);
  const capacity = meta.capacity != null && meta.capacity > 1 ? meta.capacity : undefined;
  if (!method && !capacity && !meta.preprinted && !parts.length) return null;
  return (
    <details className="group border-t border-border/60">
      <summary className="flex cursor-pointer items-center gap-2 py-3 text-sm font-medium text-primary">
        <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
        Параметры упаковки{parts.length > 0 && ` и состав (${parts.length})`}
      </summary>
      <dl>
        {method && <Field label="Способ эмиссии">{method}</Field>}
        {capacity != null && <Field label="Вместимость">{numberText(capacity)}</Field>}
        {meta.preprinted && <Field label="Предварительная печать">Да</Field>}
      </dl>
      {parts.map((part, index) => {
        const gtin = part.gtin || part.GTIN;
        return (
          <section key={index} className="border-t py-2">
            <h4 className="py-2 font-semibold [overflow-wrap:anywhere]">
              {gtin ? `GTIN ${gtin}` : `Продукт #${part.productId}`}
            </h4>
            <dl>
              {typeof part.quantityPerSet === "number" && <Field label="В наборе">{numberText(part.quantityPerSet)}</Field>}
              {typeof part.totalDemandQty === "number" && <Field label="Требуется">{numberText(part.totalDemandQty)}</Field>}
              {typeof part.reservedQty === "number" && <Field label="Зарезервировано">{numberText(part.reservedQty)}</Field>}
            </dl>
          </section>
        );
      })}
    </details>
  );
}

export default function PackagingTab({ job }: { job: AdminJobDto }) {
  const { data: { data: levels } = {} } = useEnum<EnumUnit>({ name: "package-levels" });
  const { data: { data: methods } = {} } = useEnum<EnumUnit>({ name: "emission-method" });
  const [showAll, setShowAll] = useState(false);
  const global = counters(job.counters?.global);
  const rows = packageRows(job);
  const totals = global.filter(([, count]) => showAll || count !== 0);
  const visible = rows.filter((row) => showAll || !inactiveWithoutActivity(row));
  const hasExtra = showAll || totals.length < global.length || visible.length < rows.length ||
    rows.some((row) => levelMetrics(row, false).length < levelMetrics(row, true).length);

  return (
    <div className="space-y-4">
      {hasExtra && (
        <label className="flex w-fit cursor-pointer items-center gap-2 px-1 text-sm">
          <input type="checkbox" className="size-4 shrink-0 accent-primary"
            checked={showAll} onChange={(event) => setShowAll(event.target.checked)} />
          Показать нулевые счётчики и отключённые уровни
        </label>
      )}
      {totals.length > 0 && (
        <Panel title="Общие счётчики" icon={Hash}><Metrics items={totals} /></Panel>
      )}
      {!totals.length && !visible.length && (
        <p className="app-surface p-5 text-muted-foreground">
          {hasExtra ? "Пока нет активных уровней и ненулевых счётчиков" : "Данных об упаковках пока нет"}
        </p>
      )}
      {visible.map((row) => {
        const info = packLevel(row.level);
        const name = levels?.[row.level]?.description ??
          (info.tone === "unknown" ? `Уровень ${row.level}` : info.label);
        const metrics = levelMetrics(row, showAll);
        return (
          <Panel key={row.level}
            title={<PackLevelLabel level={row.level} plain>{name}</PackLevelLabel>}
            state={row.metadata?.isActive === false && <span className="text-sm text-muted-foreground">Отключён</span>}>
            {metrics.length > 0 ? <Metrics items={metrics} /> : (
              <p className="py-3 text-sm text-muted-foreground">Нет данных о движении кодов</p>
            )}
            <PackageDetails row={row} methods={methods} />
          </Panel>
        );
      })}
    </div>
  );
}
