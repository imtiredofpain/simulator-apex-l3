import type { EnumsUnits } from "@shared/api/hooks/enums/types";
import type { AdminJobDto, AdminJobPackageMetadata } from "../admin/types";
import { packLevel } from "../../../shared/lib/packLevel.ts";
import { formatDateTime } from "./formatDateTime.ts";

export function numberText(value: number) {
  return value.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
}

export function dateText(value: unknown) {
  const date = formatDateTime(typeof value === "string" ? value : null);
  return date === "—" ? undefined : date;
}

export function enumText(values: EnumsUnits | undefined, key: unknown) {
  if (key == null || key === "") return;
  const entry = values?.[String(key)];
  return entry?.description?.trim() || entry?.name || String(key);
}

function durationText(value: unknown) {
  if (typeof value !== "string" || !value) return;
  const parts = /^(-)?(?:(\d+)\.)?(\d+):(\d\d):(\d\d)$/.exec(value);
  if (!parts) return value;
  const units = ["дн.", "ч", "мин", "с"];
  const duration = parts.slice(2).map((part, index) =>
    Number(part) ? `${Number(part)} ${units[index]}` : "",
  ).filter(Boolean).join(" ");
  return duration ? (parts[1] || "") + duration : "0 мин";
}

type Settings = Record<string, unknown>;
export type SettingRow = [label: string, value: string | undefined];

export function productionRows(
  settings: Settings,
  methods?: EnumsUnits,
  units?: EnumsUnits,
): SettingRow[] {
  const method = settings.calculationMethod;
  if (method == null) return [];
  const rows: SettingRow[] = [["Способ расчёта", enumText(methods, method)]];
  if (Number(method) === 2) {
    rows.push(["Дата и время", dateText(settings.fixedProductionDate) ?? "Не указаны"]);
  } else if (Number(method) === 1) {
    const amount = settings.shiftAmount ?? settings.timeShift;
    const unit = settings.shiftUnit ?? settings.timeShiftUnit;
    rows[0][1] = "Со сдвигом";
    if (amount != null) {
      const abbreviations = ["г.", "мес.", "нед.", "дн.", "ч", "мин", "с", "мс"];
      const suffix = unit == null ? undefined : abbreviations[Number(unit)] ?? enumText(units, unit);
      rows.push(["Сдвиг", [amount, suffix].join(" ").trim()]);
    }
  }
  return rows;
}

export function partialReportSections(
  settings: Settings,
  rules?: EnumsUnits,
  levels?: EnumsUnits,
) {
  const schedule: SettingRow[] = [];
  const selection: SettingRow[] = [];
  if (settings.use !== true) return { schedule, selection };
  const { startTime, inclusionRule, productionDateOffset, allowManual } = settings;
  const ruleLabels: Record<string, string> = {
    0: "По времени производства со сдвигом",
    1: "По дате производства со сдвигом",
    2: "До текущего момента включительно",
    3: "По сегодняшний день включительно",
  };
  schedule.push(
    ["Начало", typeof startTime === "string" ? startTime.replace(/^([0-9]{2}:[0-9]{2}):00$/, "$1") : undefined],
    ["Интервал", durationText(settings.interval)],
  );
  selection.push(
    ["Уровни упаковки", enumText(levels, settings.packageLevelRule)],
    ["Правило включения", ruleLabels[String(inclusionRule)] ?? enumText(rules, inclusionRule)],
  );
  if (String(inclusionRule) === "0") {
    selection.push(["Сдвиг времени", durationText(settings.productionTimeOffset)]);
  } else if (String(inclusionRule) === "1" && productionDateOffset != null) {
    selection.push(["Сдвиг даты", `${productionDateOffset} дн.`]);
  }
  if (typeof allowManual === "boolean") {
    schedule.push(["Ручное формирование", !allowManual ? "Запрещено"
      : settings.needPartialReportManual ? "Отчёт запрошен" : "Разрешено"]);
  }
  schedule.push(["Последний автоматический отчёт", dateText(settings.lastTimeAuto)]);
  if (allowManual) schedule.push(["Последний ручной отчёт", dateText(settings.lastTimeManual)]);
  return {
    schedule: schedule.filter(([, value]) => !!value),
    selection: selection.filter(([, value]) => !!value),
  };
}

export const counterLabels: Record<string, string> = {
  reserved_qty: "Зарезервировано",
  total_demand_qty: "Требуется",
  reported: "Передано в отчётах",
  total_received_weight: "Общий полученный вес",
  total_errors: "Ошибки",
  sent_to_line: "Отправлено на линию",
  received_from_line: "Получено с линии",
  produced_reported: "Передано в ЦРПТ",
  confirmed: "Подтверждено",
  read: "Считано",
  fill: "Заполнено",
  dropout: "Выбраковано",
  aggregated: "Агрегировано",
  packaged: "Упаковано",
  reserved: "В резерве",
};

export function counters(values: Record<string, unknown> = {}) {
  return Object.entries(values).filter(
    (entry): entry is [string, number] => typeof entry[1] === "number" && Number.isFinite(entry[1]),
  );
}

export interface PackageRow {
  level: string;
  metadata?: AdminJobPackageMetadata;
  demand?: number;
  reserved?: number;
  metrics: [string, number][];
}

// В packageMetadata ключом может быть UNIT, в counters.byLevel — 10.
function levelKey(value: string | number) {
  const level = packLevel(value);
  return "id" in level ? String(level.id) : String(value);
}

export function packageRows(job: Pick<AdminJobDto, "packageMetadata" | "counters">) {
  const rows = new Map<string, PackageRow>();
  for (const [key, metadata] of Object.entries(job.packageMetadata ?? {})) {
    const level = levelKey(metadata.packageLevel ?? key);
    rows.set(level, {
      level, metadata, demand: metadata.totalDemandQty, reserved: metadata.reservedQty, metrics: [],
    });
  }
  for (const [key, values] of Object.entries(job.counters?.byLevel ?? {})) {
    const level = levelKey(key);
    const row: PackageRow = rows.get(level) ?? { level, metrics: [] };
    for (const [name, value] of counters(values)) {
      if (name === "total_demand_qty") row.demand = value;
      else if (name === "reserved_qty") row.reserved = value;
      else row.metrics.push([name, value]);
    }
    rows.set(level, row);
  }
  return [...rows.values()].sort((a, b) => a.level.localeCompare(b.level, "ru", { numeric: true }));
}

export function inactiveWithoutActivity(row: PackageRow) {
  return row.metadata?.isActive === false && !row.reserved &&
    !row.metrics.some(([, value]) => value !== 0) &&
    !row.metadata.components?.some((part) => part.reservedQty);
}

const movementOrder = ["sent_to_line", "received_from_line", "produced_reported"];

export function levelMetrics(row: PackageRow, showAll: boolean) {
  const { demand, reserved, metadata } = row;
  const needsReserve = !metadata?.preprinted && ![0, 1, 2].includes(Number(metadata?.emissionMethod));
  const result: [string, number][] = [];
  if (demand != null && (showAll || demand !== 0)) result.push(["total_demand_qty", demand]);
  if (reserved != null && (showAll || reserved !== 0 || (demand && needsReserve))) {
    result.push(["reserved_qty", reserved]);
  }
  const metrics = new Map(row.metrics.filter(([, count]) => showAll || count !== 0));
  for (const key of movementOrder) {
    const value = metrics.get(key);
    if (value != null) {
      result.push([key, value]);
      metrics.delete(key);
    }
  }
  return [...result, ...metrics];
}
