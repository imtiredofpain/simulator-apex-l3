import { useState, type ReactNode } from "react";
import { Badge } from "@shared/components/ui/badge";
import { Button } from "@shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@shared/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@shared/components/ui/tabs";
import { Skeleton } from "@shared/components/ui/skeleton";
import {
  Activity,
  Boxes,
  CircleAlert,
  ChevronDown,
  FileText,
  ChartPie,
  CircleCheck,
  ClipboardList,
  ListOrdered,
  Server,
  type LucideIcon,
  PackageSearch,
  Radio,
  RefreshCw,
  Workflow,
} from "lucide-react";
import extractApiError from "@shared/api/extractApiError";
import { useDashboardPacks, useQueryDashboard } from "../hooks/useQueryDashboard";
import { dashboardServices, type DashboardServiceItem } from "../services";
import type {
  DashboardBufferServiceDto,
  DashboardDocumentServiceDto,
  DashboardDocumentsDto,
  DashboardJobServiceDto,
  DashboardJobsDto,
  DashboardMetricWindowDto,
  DashboardProcessingTimeDto,
  DashboardServiceHealthDto,
} from "../types";

const integerFormatter = new Intl.NumberFormat("ru-RU");
const decimalFormatter = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 1,
});

const documentTypeLabels: Record<string, string> = {
  GISMT_INTRODUCTION: "Ввод в оборот",
  GISMT_CIS_INFORMATION_CHANGE: "Изменение сведений КИЗ",
  SUZ_APPLICATION_REPORT: "Отчет СУЗ",
  SUZ_ORDER: "Заказ СУЗ",
  CRPT_PRODUCTION_REPORT: "Отчет о производстве",
  GISMT_AGGREGATION: "Агрегация ГИС МТ",
};

function formatInteger(value: number) {
  return integerFormatter.format(value);
}

function formatDecimal(value: number) {
  return decimalFormatter.format(value);
}

function formatPercentage(value: number, total: number) {
  if (total <= 0) return 0;
  return Number(((value / total) * 100).toFixed(1));
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ru-RU");
}

function formatDuration(value: number | null) {
  if (value === null) return "—";

  const totalSeconds = Math.max(0, Math.round(value));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days} д ${hours} ч`;
  if (hours > 0) return `${hours} ч ${minutes} мин`;
  if (minutes > 0) return `${minutes} мин ${seconds} сек`;
  return `${seconds} сек`;
}

function formatLabel(value: string) {
  return documentTypeLabels[value] ?? value.replaceAll("_", " ");
}

function mapEntries(values: Record<string, number>) {
  return Object.entries(values).sort((a, b) => b[1] - a[1]);
}

function renderUnknown(value: unknown) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "Не удалось отобразить значение";
  }
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-12 w-64" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map(key => <Skeleton className="h-36" key={key} />)}
      </div>
      <Skeleton className="h-9 w-1/2" />
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

function Metric({
  icon: Icon, label, value, children,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <div className="dashboard-metric min-w-0 px-4 py-4 sm:px-5 sm:py-5">
      <dt className="flex items-center gap-2 text-sm font-medium">
        <Icon size={17} />{label}
      </dt>
      <dd className="metric-value mt-2 break-words font-normal leading-tight tracking-[-.045em]" data-long={value.length > 12}>
        {value}
      </dd>
      <dd className="mt-2 text-xs leading-relaxed text-muted-foreground">{children}</dd>
    </div>
  );
}

function PanelTitle({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight">
      <Icon className="size-[18px] text-primary" />{children}
    </h2>
  );
}

function DistributionList({ values, total }: { values: Record<string, number>; total: number }) {
  const items = mapEntries(values);
  if (!items.length) return <p className="text-sm text-muted-foreground">Нет данных по статусам</p>;
  return (
    <div className="space-y-4">
      {items.map(([label, value], index) => {
        const percentage = formatPercentage(value, total);
        return (
          <div key={label} className="space-y-2">
            <div className="flex flex-wrap justify-between gap-2 text-[13px]">
              <span className="break-all">{formatLabel(label)}</span>
              <span className="font-medium">
                {formatInteger(value)}
                <span className="ml-3 text-xs font-normal text-muted-foreground">{formatDecimal(percentage)}%</span>
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="distribution-bar h-full rounded-full transition-[width] duration-300"
                style={{ width: Math.min(100, percentage) + "%", background: chartColor(index) }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function chartColor(index: number) {
  return index < 5 ? `var(--chart-${index + 1})` : `hsl(${index * 137.5} 40% 56%)`;
}

function DocumentChart({ documents }: { documents: DashboardDocumentsDto }) {
  const [dimension, setDimension] = useState<"byType" | "byStatus">("byType");
  const items = mapEntries(documents[dimension]);
  const sum = items.reduce((count, [, value]) => count + value, 0);
  // A partial breakdown leaves an empty arc instead of inflating the listed categories.
  const denominator = Math.max(sum, documents.total, 1);
  const arcs = [];
  let start = 0;
  for (const [index, [name, value]] of items.entries()) {
    const length = (value / denominator) * 100;
    const gap = length === 100 ? 0 : Math.min(.6, length / 4);
    arcs.push({ name, value, start, length, gap, color: chartColor(index) });
    start += length;
  }

  return (
    <section className="app-surface min-w-0 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PanelTitle icon={FileText}>Документы</PanelTitle>
        <div className="flex gap-0.5 rounded-lg bg-muted p-1" role="group" aria-label="Группировка документов">
          {(["byType", "byStatus"] as const).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={dimension === key}
              onClick={() => setDimension(key)}
              className="rounded-md px-2.5 py-1 text-xs text-muted-foreground transition-colors aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"
            >
              {key === "byType" ? "По типам" : "По статусам"}
            </button>
          ))}
        </div>
      </div>
      <div key={dimension} className="reveal-data my-6 flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative size-40 shrink-0">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" fill="none" strokeWidth="12" aria-hidden>
            <circle cx="60" cy="60" r="52" stroke="var(--muted)" />
            {arcs.map(({ name, length, start, gap, color }) => (
              <circle
                key={name}
                cx="60" cy="60" r="52" pathLength="100"
                stroke={color}
                strokeDasharray={`${length - gap} 100`}
                strokeDashoffset={-start}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-muted-foreground">Всего</span>
            <strong className={documents.total > 999999 ? "text-sm" : "text-xl font-semibold tracking-tight"}>
              {formatInteger(documents.total)}
            </strong>
          </div>
        </div>
        <ul className="max-h-48 w-full min-w-0 space-y-3 overflow-auto text-[13px]">
          {!arcs.length && <li className="text-muted-foreground">Распределение пока недоступно</li>}
          {arcs.map(({ name, value, color }) => (
            <li key={name} className="flex items-center gap-2.5">
              <span className="size-2 shrink-0 rounded-sm" style={{ background: color }} />
              <span className="mr-auto min-w-0 break-words">{formatLabel(name)}</span>
              <span className="font-medium">{formatInteger(value)}</span>
              <span className="w-12 shrink-0 text-right text-xs text-muted-foreground">
                {formatDecimal(formatPercentage(value, documents.total))}%
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Totals items={[
        ["В ожидании", documents.pending], ["Завершено", documents.completed],
        ["Неудачные", documents.failed], ["С ошибками", documents.withErrors],
      ]} />
    </section>
  );
}

function Totals({ items }: { items: Array<[string, number]> }) {
  return (
    <dl className="grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4">
      {items.map(([name, count]) => (
        <div key={name}>
          <dt className="text-xs text-muted-foreground">{name}</dt>
          <dd className="mt-1 text-sm font-medium">{formatInteger(count)}</dd>
        </div>
      ))}
    </dl>
  );
}

function WorkerDetails({ item }: { item: DashboardServiceItem }) {
  const { metrics } = item;
  if (!metrics) return null;
  const time = (value: string | null) => value ? formatDateTime(value) : "—";
  const duration = metrics.lastDurationMs;
  const rows = [
    ["Последний сигнал", time(metrics.lastHeartbeat)],
    ["Начало последнего запуска", time(metrics.lastStartedAt)],
    ["Последний успех", time(metrics.lastSuccessAt)],
    ["Следующий запуск", time(metrics.nextRunAt)],
    ["Длительность завершённого запуска", duration == null ? "—" : duration < 1000
      ? `${formatInteger(duration)} мс` : formatDuration(duration / 1000)],
    [metrics.isExecuting ? "Обработано сейчас" : "За последний запуск", formatInteger(metrics.processed)],
    ["Обработано с запуска службы", formatInteger(metrics.totalProcessed)],
    ["Ошибок подряд", formatInteger(metrics.consecutiveErrors)],
  ];
  return (
    <div className="mt-3 rounded-lg bg-muted/40 p-3 text-xs">
      <dl className="space-y-2">
        {rows.map(([name, value]) => (
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1" key={name}>
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {metrics.lastError && (
        <div className="mt-3 space-y-1 border-t pt-2">
          <p className="text-muted-foreground">Последняя ошибка · {time(metrics.lastErrorAt)}</p>
          <p className={metrics.consecutiveErrors ? "break-words text-destructive" : "break-words"}>{metrics.lastError}</p>
        </div>
      )}
    </div>
  );
}

function ServiceRow({ item, detailed }: { item: DashboardServiceItem; detailed: boolean }) {
  const { label, serviceName, variant, status } = item;
  const heading = (
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium" title={serviceName}>{label}</p>
        {detailed && <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{serviceName}</p>}
      </div>
      <Badge variant={variant}>{status}</Badge>
    </div>
  );
  return (
    <li className={detailed ? "min-w-0 border-b py-3" : "py-2.5"}>
      {detailed && item.metrics ? (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded focus-visible:ring-2 focus-visible:ring-ring">
            {heading}
            <ChevronDown className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" />
          </summary>
          <WorkerDetails item={item} />
        </details>
      ) : heading}
    </li>
  );
}

function ServicesOverview({ items, detailed = false }: { items: DashboardServiceItem[]; detailed?: boolean }) {
  return (
    <section className={`app-surface min-w-0 p-5 sm:p-6 ${detailed ? "xl:col-span-3" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PanelTitle icon={Activity}>Фоновые сервисы</PanelTitle>
        <span className="text-xs text-muted-foreground">Всего {items.length}</span>
      </div>
      {detailed && items.some(item => item.metrics) && (
        <p className="mt-2 text-sm text-muted-foreground">
          Раскройте сервис, чтобы посмотреть время запусков, объём работы и последнюю ошибку.
          Время указано в вашем часовом поясе. Прочерк означает, что данных пока нет.
        </p>
      )}
      <ul className={detailed
        ? "mt-3 grid items-start gap-x-6 xl:grid-cols-2"
        : "mt-3 max-h-80 divide-y overflow-y-auto pr-2"}>
        {items.map(item => <ServiceRow key={item.serviceName} item={item} detailed={detailed} />)}
      </ul>
    </section>
  );
}

function MetricWindow({
  title,
  metric,
}: {
  title: string;
  metric: DashboardMetricWindowDto;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
      <p className="technical-label text-foreground/55">{title}</p>
      <div className="mt-2 grid grid-cols-3 gap-3 text-sm">
        <div>
          <p className="text-muted-foreground">С запуска</p>
          <p className="font-semibold">
            {formatInteger(metric.totalSinceStart)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">5 минут</p>
          <p className="font-semibold">{formatInteger(metric.last5Minutes)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">В минуту</p>
          <p className="font-semibold">{formatDecimal(metric.perMinute)}</p>
        </div>
      </div>
    </div>
  );
}

function ProcessingTimeCard({
  processingTime,
}: {
  processingTime: DashboardProcessingTimeDto;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5">
      <p className="technical-label text-foreground/55">Время обработки</p>
      <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-muted-foreground">Среднее</p>
          <p className="font-semibold">
            {formatDecimal(processingTime.avgMs)} мс
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">P95</p>
          <p className="font-semibold">
            {formatDecimal(processingTime.p95Ms)} мс
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Минимум</p>
          <p className="font-semibold">
            {formatDecimal(processingTime.minMs)} мс
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Максимум</p>
          <p className="font-semibold">
            {formatDecimal(processingTime.maxMs)} мс
          </p>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Выборка: {formatInteger(processingTime.sampleCount)}
      </p>
    </div>
  );
}

function ServiceCard({
  item,
  health,
  children,
}: {
  item: DashboardServiceItem;
  health: DashboardServiceHealthDto;
  children: ReactNode;
}) {
  const border = item.variant === "destructive" ? "border-t-destructive/70"
    : item.variant === "success" ? "border-t-emerald-500/60" : "border-t-muted";

  return (
    <Card className={`overflow-hidden border-border border-t-2 bg-card ${border}`}>
      <CardHeader className="gap-4 border-b border-border/50 p-5">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Radio className="size-4 text-primary" />{item.label}
            </CardTitle>
            <Badge variant={item.variant}>{item.status}</Badge>
          </div>
          <p className="break-all font-mono text-xs text-muted-foreground">{health.serviceName}</p>
          <CardDescription className="text-xs">
            Последний сигнал · {health.isRunning ? formatDateTime(health.lastHeartbeat) : "—"}
          </CardDescription>
        </div>
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/25 p-3 text-sm">
          <div className="border-r border-border/60">
            <p className="technical-label text-muted-foreground">
              Время работы
            </p>
            <p className="font-semibold">{health.isRunning ? health.uptime : "—"}</p>
          </div>
          <div>
            <p className="technical-label text-muted-foreground">
              Задержка сигнала
            </p>
            <p className="font-semibold">
              {health.isRunning ? `${formatDecimal(health.secondsSinceLastHeartbeat)} сек` : "—"}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-5">{children}</CardContent>
    </Card>
  );
}

function ServiceProgressCard({
  lastProgressAt,
  secondsSinceLastProgress,
  isProgressStalled,
}: {
  lastProgressAt: string | null;
  secondsSinceLastProgress: number | null;
  isProgressStalled: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3.5 ${
        isProgressStalled
          ? "border-destructive/35 bg-destructive/5"
          : "border-emerald-500/20 bg-emerald-500/5"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="technical-label text-foreground/55">
            Последний прогресс
          </p>
          <p className="mt-1 text-sm font-semibold">
            {lastProgressAt
              ? formatDateTime(lastProgressAt)
              : "Ещё не зафиксирован"}
          </p>
        </div>
        <Badge variant={isProgressStalled ? "destructive" : "success"}>
          {isProgressStalled ? "Нет прогресса" : "Штатно"}
        </Badge>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Без изменения состояния: {formatDuration(secondsSinceLastProgress)}
      </p>
    </div>
  );
}

function JobServiceCard({ service, item }: { service: DashboardJobServiceDto; item: DashboardServiceItem }) {
  const activeJobs = Object.entries(service.activeJobs);

  return (
    <ServiceCard item={item} health={service.health}>
      <ServiceProgressCard
        lastProgressAt={service.lastProgressAt}
        secondsSinceLastProgress={service.secondsSinceLastProgress}
        isProgressStalled={service.isProgressStalled}
      />
      <MetricWindow title="Обработано" metric={service.processed} />
      <MetricWindow title="Ошибки" metric={service.failed} />
      <MetricWindow title="Таймауты" metric={service.timeout} />
      <MetricWindow title="С продвижением" metric={service.progressed} />
      <MetricWindow title="Без продвижения" metric={service.withoutProgress} />
      <ProcessingTimeCard processingTime={service.processingTime} />
      <div className="rounded-lg border border-border/60 p-3">
        <p className="text-sm font-medium">
          Задания в обработке: {formatInteger(service.activeJobsCount)}
        </p>
        {activeJobs.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Сейчас активных заданий нет.
          </p>
        ) : (
          <div className="mt-2 flex max-h-48 flex-col gap-2 overflow-y-auto pr-1">
            {activeJobs.map(([jobId, startedAt]) => (
              <div key={jobId} className="rounded-md bg-muted/40 p-2 text-sm">
                <p className="font-medium">Задание #{jobId}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Обрабатывается с {formatDateTime(startedAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </ServiceCard>
  );
}

function DocumentServiceCard({
  service,
  item,
}: {
  service: DashboardDocumentServiceDto;
  item: DashboardServiceItem;
}) {
  const activeDocuments = Object.entries(service.activeDocuments);

  return (
    <ServiceCard item={item} health={service.health}>
      <ServiceProgressCard
        lastProgressAt={service.lastProgressAt}
        secondsSinceLastProgress={service.secondsSinceLastProgress}
        isProgressStalled={service.isProgressStalled}
      />
      <MetricWindow title="Обработано" metric={service.processed} />
      <MetricWindow title="Ошибки" metric={service.failed} />
      <MetricWindow title="С продвижением" metric={service.progressed} />
      <MetricWindow title="Без продвижения" metric={service.withoutProgress} />
      <ProcessingTimeCard processingTime={service.processingTime} />
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border/60 p-3">
          <p className="text-sm text-muted-foreground">Активные документы</p>
          <p className="text-xl font-semibold">
            {formatInteger(service.activeDocumentsCount)}
          </p>
        </div>
        <div
          className={`rounded-lg border p-3 ${
            service.unknownDocumentTypeCount > 0
              ? "border-amber-500/30 bg-amber-500/5"
              : "border-border/60"
          }`}
        >
          <p className="text-sm text-muted-foreground">Неизвестный тип</p>
          <p className="text-xl font-semibold">
            {formatInteger(service.unknownDocumentTypeCount)}
          </p>
        </div>
      </div>
      <div className="rounded-lg border border-border/60 p-3">
        <p className="text-sm font-medium">Документы в обработке</p>
        {activeDocuments.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Сейчас активных документов нет.
          </p>
        ) : (
          <div className="mt-2 flex max-h-48 flex-col gap-2 overflow-y-auto pr-1">
            {activeDocuments.map(([id, startedAt]) => (
              <div key={id} className="rounded-md bg-muted/40 p-2 text-xs">
                <p className="break-all font-medium">{id}</p>
                <p className="mt-1 text-muted-foreground">
                  С {formatDateTime(startedAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </ServiceCard>
  );
}

function BufferServiceCard({
  service,
  item,
}: {
  service: DashboardBufferServiceDto;
  item: DashboardServiceItem;
}) {
  return (
    <ServiceCard item={item} health={service.health}>
      <div className="flex items-center justify-between rounded-lg border border-border/60 p-3">
        <div>
          <p className="text-sm font-medium">Буферизация</p>
          <p className="text-sm text-muted-foreground">
            Управляет пополнением и созданием заказов
          </p>
        </div>
        <Badge variant={service.enabled ? "success" : "secondary"}>
          {service.enabled ? "Включена" : "Выключена"}
        </Badge>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
        <div className="rounded-lg border border-border/60 p-3">
          <p className="text-sm text-muted-foreground">Пакетов проверено</p>
          <p className="text-xl font-semibold">
            {formatInteger(service.totalPackagesChecked)}
          </p>
        </div>
        <div className="rounded-lg border border-border/60 p-3">
          <p className="text-sm text-muted-foreground">Заказов создано</p>
          <p className="text-xl font-semibold">
            {formatInteger(service.totalOrdersCreated)}
          </p>
        </div>
        <div className="rounded-lg border border-border/60 p-3">
          <p className="text-sm text-muted-foreground">Нужно пополнение</p>
          <p className="text-xl font-semibold">
            {formatInteger(service.totalPackagesNeedingReplenishment)}
          </p>
        </div>
      </div>
      <MetricWindow title="Создание заказов" metric={service.ordersCreated} />
    </ServiceCard>
  );
}

function JobQueueCard({ jobs }: { jobs: DashboardJobsDto }) {
  const queueGroups = [...jobs.queueGroups].sort(
    (left, right) => right.count - left.count,
  );
  const queuedTotal = queueGroups.reduce(
    (total, group) => total + group.count,
    0,
  );

  return (
    <Card className="overflow-hidden border-border bg-card">
      <CardHeader className="border-b border-border/50 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <PanelTitle icon={Workflow}>Очередь заданий</PanelTitle>
            <CardDescription className="mt-1">
              Задания, доступные обработчику сейчас, и отложенные повторы.
            </CardDescription>
          </div>
          <Badge variant="outline" className="w-fit bg-background/45">
            Групп в очереди: {formatInteger(queueGroups.length)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">Готовы к обработке</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatInteger(jobs.eligibleNow)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Могут быть взяты JobService сейчас
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">Запланированы</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatInteger(jobs.scheduled)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ожидают наступления времени повтора
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/15 p-4">
            <p className="text-sm text-muted-foreground">Всего в группах</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatInteger(queuedTotal)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Активные статусы по организациям
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/15 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="technical-label text-foreground/55">
              Дольше всех ожидает обработки
            </p>
            <p className="mt-1 text-sm font-semibold">
              {jobs.oldestEligibleAt
                ? formatDateTime(jobs.oldestEligibleAt)
                : "Нет заданий, готовых к обработке"}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-muted-foreground">
              Ожидает обработки
            </p>
            <p className="text-lg font-semibold">
              {formatDuration(jobs.oldestEligibleAgeSeconds)}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium">Группы активных заданий</p>
            <span className="text-xs text-muted-foreground">
              Организация · статус
            </span>
          </div>
          {queueGroups.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-600 dark:text-emerald-300">
              Очередь активных заданий пуста.
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto rounded-xl border border-border/60">
              <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] gap-4 border-b border-border/60 bg-muted/30 px-4 py-2 text-xs font-medium text-muted-foreground sm:grid">
                <span>Организация</span>
                <span>Статус</span>
                <span>Количество</span>
              </div>
              {queueGroups.map((group) => (
                <div
                  key={`${group.organizationId}-${group.status}`}
                  className="grid gap-2 border-b border-border/50 px-4 py-3 text-sm last:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-center sm:gap-4"
                >
                  <span className="font-medium">
                    <span className="mr-1 text-muted-foreground sm:hidden">
                      Организация:
                    </span>
                    {group.organizationId}
                  </span>
                  <span className="break-words text-muted-foreground">
                    {formatLabel(group.status)}
                  </span>
                  <Badge variant="secondary" className="w-fit tabular-nums">
                    {formatInteger(group.count)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function DocumentQueueCard({
  documents,
}: {
  documents: DashboardDocumentsDto;
}) {
  const queueGroups = [...documents.queueGroups].sort(
    (left, right) => right.count - left.count,
  );

  return (
    <Card className="overflow-hidden border-border bg-card">
      <CardHeader className="border-b border-border/50 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <PanelTitle icon={Workflow}>Очередь документов</PanelTitle>
            <CardDescription className="mt-1">
              Готовность к обработке, отложенные повторы и ожидающие документы.
            </CardDescription>
          </div>
          <Badge variant="outline" className="w-fit bg-background/45">
            Групп в очереди: {formatInteger(queueGroups.length)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">Готовы сейчас</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatInteger(documents.eligibleNow)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Могут быть взяты сервисом
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">Запланированы</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatInteger(documents.scheduled)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ожидают времени повтора
            </p>
          </div>
          <div
            className={`rounded-xl border p-4 ${
              documents.blocked > 0
                ? "border-amber-500/30 bg-amber-500/5"
                : "border-border/60 bg-muted/15"
            }`}
          >
            <p className="text-sm text-muted-foreground">Заблокированы</p>
            <p className="mt-1 text-2xl font-semibold">
              {formatInteger(documents.blocked)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ожидают внешнего действия
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/15 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="technical-label text-foreground/55">
              Дольше всех ожидает обработки
            </p>
            <p className="mt-1 text-sm font-semibold">
              {documents.oldestEligibleAt
                ? formatDateTime(documents.oldestEligibleAt)
                : "Нет документов, ожидающих обработки"}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-muted-foreground">
              Время ожидания обработки
            </p>
            <p className="text-lg font-semibold">
              {formatDuration(documents.oldestEligibleAgeSeconds)}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium">Незавершённые группы</p>
            <span className="text-xs text-muted-foreground">
              Организация · тип · статус
            </span>
          </div>
          {queueGroups.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-600 dark:text-emerald-300">
              Очередь незавершённых документов пуста.
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto rounded-xl border border-border/60">
              <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1.2fr)_auto] gap-4 border-b border-border/60 bg-muted/30 px-4 py-2 text-xs font-medium text-muted-foreground sm:grid">
                <span>Организация</span>
                <span>Тип документа</span>
                <span>Статус</span>
                <span>Количество</span>
              </div>
              {queueGroups.map((group) => (
                <div
                  key={`${group.organizationId}-${group.documentType}-${group.status}`}
                  className="grid gap-2 border-b border-border/50 px-4 py-3 text-sm last:border-b-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1.2fr)_auto] sm:items-center sm:gap-4"
                >
                  <span className="font-medium">
                    <span className="mr-1 text-muted-foreground sm:hidden">
                      Организация:
                    </span>
                    {group.organizationId}
                  </span>
                  <span className="break-words text-muted-foreground">
                    {formatLabel(group.documentType)}
                  </span>
                  <span className="break-words">{formatLabel(group.status)}</span>
                  <Badge variant="secondary" className="w-fit tabular-nums">
                    {formatInteger(group.count)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function SystemDashboard() {
  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQueryDashboard();
  const packs = useDashboardPacks();
  const status = extractApiError(error).status;
  const [refreshing, setRefreshing] = useState(false);
  async function refresh() {
    setRefreshing(true);
    try {
      packs.refreshEstimate();
      await refetch({ cancelRefetch: false });
    } finally {
      setRefreshing(false);
    }
  }

  if (isLoading && !response) {
    return <DashboardSkeleton />;
  }

  if (!response?.data || status === 401 || status === 403) {
    return (
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>Обзор системы недоступен</CardTitle>
          <CardDescription>
            Не удалось получить данные мониторинга. Попробуйте обновить запрос.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" />
            Обновить
          </Button>
        </CardContent>
      </Card>
    );
  }

  const dashboard = response.data;
  const { documents, jobs, backgroundServices } = dashboard;
  const { counts, estimate } = packs;
  const packValue = counts ? formatInteger(counts.total) : estimate != null ? "≈ " + formatInteger(estimate) : "—";
  const { jobService, documentService, bufferService, recentErrors } = backgroundServices;
  const services = dashboardServices(backgroundServices);
  const complete = Boolean(backgroundServices.workers?.length);
  const healthy = services.issues === 0;
  const enabled = services.items.length - services.disabled;

  return (
    <section className="page-frame mx-auto flex max-w-[1680px] flex-col gap-6 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="page-heading">Обзор системы</h1>
          {!healthy ? (
            <span className="flex items-center gap-1.5 text-[13px] text-destructive">
              <CircleAlert size={16} />Требуют внимания · {services.issues}
            </span>
          ) : complete && (
            <span className="flex items-center gap-1.5 text-[13px] text-primary">
              <CircleCheck size={16} />Все включённые сервисы запущены
            </span>
          )}
          {!complete && <span className="text-sm text-muted-foreground">Для полного списка сервисов обновите API</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className={isError ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
            {isError ? "Сбой обновления. Данные на " : "Сводка на "}{formatDateTime(response.timestamp)}
          </span>
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={refreshing} aria-busy={isFetching}>
            <RefreshCw className={refreshing ? "animate-spin" : ""} />Обновить
          </Button>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:gap-4">
        <Metric label="Задания" icon={ClipboardList} value={formatInteger(jobs.total)}>
          К запуску {formatInteger(jobs.eligibleNow)} · Отложено {formatInteger(jobs.scheduled)}
        </Metric>
        <Metric label="Документы" icon={FileText} value={formatInteger(documents.total)}>
          К обработке {formatInteger(documents.eligibleNow)} · Сбоев {formatInteger(documents.failed)}
        </Metric>
        <Metric label="Пакеты" icon={Boxes} value={packValue}>
          {counts ? "Снимок на " + formatDateTime(counts.countedAtUtc)
            : packs.loading ? "Получение оценки…" : estimate != null ? "Оценка PostgreSQL" : "Нет оценки"}
        </Metric>
        <Metric label="Сервисы" icon={Activity} value={`${services.running} / ${enabled}`}>
          В норме из включённых · В списке {services.items.length}
        </Metric>
      </dl>

      <Tabs defaultValue="summary" className="gap-5">
        <TabsList aria-label="Мониторинг" className="dashboard-tabs">
          <TabsTrigger value="summary"><ChartPie />Сводка</TabsTrigger>
          <TabsTrigger value="queues"><ListOrdered />Очереди</TabsTrigger>
          <TabsTrigger value="services"><Server />Сервисы</TabsTrigger>
          <TabsTrigger value="errors">
            <CircleAlert />Ошибки
            {recentErrors.length > 0 && <Badge variant="destructive">{recentErrors.length}</Badge>}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="summary">
          <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
            <DocumentChart documents={documents} />
            <ServicesOverview items={services.items} />
            <section className="app-surface min-w-0 space-y-5 p-5 sm:p-6">
              <PanelTitle icon={ClipboardList}>Задания по статусам</PanelTitle>
              <DistributionList values={jobs.byStatus} total={jobs.total} />
              <Totals items={[
                ["Всего", jobs.total], ["Активные", jobs.active],
                ["В конечном статусе", jobs.terminal], ["С ошибками", jobs.withErrors],
              ]} />
            </section>
            <section className="app-surface min-w-0 space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <PanelTitle icon={PackageSearch}>Пакеты по статусам</PanelTitle>
                <Button size="sm" variant="outline" disabled={packs.counting} onClick={packs.count}>
                  <RefreshCw className={packs.counting ? "animate-spin" : ""} />
                  {packs.counting ? "Подсчёт…" : counts ? "Обновить снимок" : "Посчитать точно"}
                </Button>
              </div>
              {packs.failed && !packs.counting && (
                <p role="alert" className="text-sm text-destructive">Не удалось обновить данные пакетов. Повторите запрос.</p>
              )}
              {counts ? (
                <>
                  <DistributionList values={counts.byStatus} total={counts.total} />
                  <p className="text-xs text-muted-foreground">
                    Снимок на {formatDateTime(counts.countedAtUtc)}. Сервер хранит результат 5 минут.
                  </p>
                </>
              ) : (
                <p role="status" className="text-sm text-muted-foreground">
                  {packs.counting ? "Идёт точный подсчёт. Можно переключаться между вкладками дашборда."
                    : "Точная разбивка по статусам загружается по запросу. На большой базе подсчёт может занять время."}
                </p>
              )}
            </section>
          </div>
        </TabsContent>
        <TabsContent value="queues" tabTitle="Очереди" className="space-y-4">
          <JobQueueCard jobs={jobs} />
          <DocumentQueueCard documents={documents} />
        </TabsContent>
        <TabsContent value="services" tabTitle="Сервисы" className="grid items-start gap-4 xl:grid-cols-3">
          <ServicesOverview items={services.items} detailed />
          <JobServiceCard service={jobService} item={services.job} />
          <DocumentServiceCard service={documentService} item={services.document} />
          <BufferServiceCard service={bufferService} item={services.buffer} />
        </TabsContent>
        <TabsContent value="errors" tabTitle="Ошибки" className="app-surface p-5">
          <PanelTitle icon={CircleAlert}>Последние ошибки</PanelTitle>
          {recentErrors.length === 0 ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <CircleCheck className="size-4 text-primary" />В журнале сервисов нет ошибок
            </p>
          ) : (
            <ul className="mt-4 divide-y">
              {recentErrors.map((item, index) => (
                <li key={index} className="py-3">
                  <pre className="overflow-auto whitespace-pre-wrap break-words text-sm">{renderUnknown(item)}</pre>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}
