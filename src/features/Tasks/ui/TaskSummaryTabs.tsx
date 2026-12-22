import type { ReactNode } from "react";
import { Field, Panel } from "./TaskInfo";
import { Link } from "react-router-dom";
import {
  ArrowUpRight, CalendarDays, ChevronDown, CircleAlert, ClipboardList, Clock3,
  FileText, Settings2,
} from "lucide-react";
import useEnum from "@shared/api/hooks/enums/useEnum";
import type { EnumUnit } from "@shared/api/hooks/enums/types";
import { Alert, AlertDescription, AlertTitle } from "@shared/components/ui/alert";
import { PATHS } from "@shared/config/pathRoute";
import type { AdminJobDto, AdminJobRelatedEntity } from "../admin/types";
import {
  dateText,
  enumText,
  numberText,
  partialReportSections,
  productionRows,
  type SettingRow,
} from "../models/taskPresentation";

function Fields({ rows }: { rows: SettingRow[] }) {
  return (
    <dl>
      {rows.map(([label, value]) => <Field key={label} label={label}>{value}</Field>)}
    </dl>
  );
}

function State({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  return (
    <span className={enabled
      ? "inline-flex rounded-md bg-primary/10 px-2.5 py-1 text-sm font-medium text-primary"
      : "inline-flex rounded-md bg-muted px-2.5 py-1 text-sm font-medium text-foreground/80"}>
      {children}
    </span>
  );
}

function Related({
  title,
  entity,
  path,
}: {
  title: string;
  entity?: AdminJobRelatedEntity | null;
  path: (id: number) => string;
}) {
  if (!entity) return null;
  const number = entity.materialNumber || entity.packageNumber || entity.lineNumber;
  const name = entity.name || number || `ID ${entity.id}`;
  return (
    <Field label={title}>
      <Link to={path(entity.id)} className="inline-flex max-w-full items-center gap-1 text-primary underline-offset-4 hover:underline">
        {name}
        <ArrowUpRight aria-hidden className="size-4 shrink-0" />
      </Link>
      {number && number !== name && <div className="text-sm font-normal text-muted-foreground">{number}</div>}
      {entity.product?.name && entity.product.name !== name && (
        <div className="text-sm font-normal text-muted-foreground">{entity.product.name}</div>
      )}
    </Field>
  );
}

export function OverviewTab({ job, description }: { job: AdminJobDto; description?: string }) {
  const { data: { data: types } = {} } = useEnum<EnumUnit>({ name: "job-type" });
  const retry = dateText(job.retryAt);
  const dates: SettingRow[] = [
    ["Плановое начало", dateText(job.plannedStartTime)],
    ["Плановое завершение", dateText(job.plannedEndTime)],
    ["Фактическое начало", dateText(job.actualStartTime)],
    ["Фактическое завершение", dateText(job.actualEndTime)],
  ];
  const service: SettingRow[] = [
    ["Код задания", job.jobCode],
    ["Внешний UUID", job.externalUuid ?? undefined],
    ["Создано", dateText(job.createdAt)],
    ["Обновлено", dateText(job.updatedAt)],
  ];

  const extraStatus = description !== job.errorMessage ? description : undefined;
  return (
    <div className="space-y-4">
      {job.errorMessage && (
        <Alert variant="destructive" className="bg-destructive/5">
          <CircleAlert className="size-4" />
          <AlertTitle>Ошибка обработки задания</AlertTitle>
          <AlertDescription className="[overflow-wrap:anywhere]">{job.errorMessage}</AlertDescription>
        </Alert>
      )}
      {(retry || extraStatus) && (
        <div className="app-surface flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
          {extraStatus && (
            <p className="[overflow-wrap:anywhere]">{extraStatus}</p>
          )}
          {retry && <p className="flex items-center gap-2"><Clock3 className="size-4 shrink-0" />Повторная попытка — {retry}</p>}
        </div>
      )}
      <Panel title="Основные сведения" icon={ClipboardList}>
        <dl>
          <Field label="Плановое количество">
            <span className="text-lg font-semibold">{numberText(job.plannedQuantity)}</span>
          </Field>
          <Field label="Тип задания">{enumText(types, job.jobType)}</Field>
          <Field label="Номер партии">{job.consignmentNumber}</Field>
          <Related title="Материал" entity={job.material} path={PATHS.materials.byId} />
          <Related title="Линия" entity={job.line} path={PATHS.lines.byId} />
          <Related title="Упаковка" entity={job.package} path={PATHS.packages.byId} />
        </dl>
      </Panel>
      {dates.some(([, value]) => value) && (
        <Panel title="Сроки выполнения" icon={CalendarDays}>
          <Fields rows={dates} />
        </Panel>
      )}
      {service.some(([, value]) => value) && (
        <details className="app-surface group px-4 sm:px-5">
          <summary className="flex cursor-pointer items-center justify-between py-4 font-medium">
            Служебная информация
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t">
            <div className="@container"><Fields rows={service} /></div>
          </div>
        </details>
      )}
    </div>
  );
}

function PartialReports({ settings }: { settings: AdminJobDto["partialReportSettings"] }) {
  const { data: { data: rules } = {} } = useEnum<EnumUnit>({ name: "partial-report-inclusion-rule" });
  const { data: { data: levels } = {} } = useEnum<EnumUnit>({ name: "package-level-rule" });
  const { schedule, selection } = partialReportSections(settings, rules, levels);
  return (
    <Panel title="Частичные отчёты" icon={FileText} state={<State enabled>Включены</State>}>
      {(schedule.length > 0 || selection.length > 0) && (
        <Fields rows={[...schedule, ...selection]} />
      )}
    </Panel>
  );
}

export function SettingsTab({ job }: { job: AdminJobDto }) {
  const { data: { data: methods } = {} } = useEnum<EnumUnit>({ name: "production-date-type" });
  const { data: { data: units } = {} } = useEnum<EnumUnit>({ name: "time-units" });
  const automation = typeof job.autoRelease === "boolean" || typeof job.autoSendToLine === "boolean";
  const production = productionRows(job.productionTimeSettings ?? {}, methods, units);
  const reports = job.partialReportSettings;
  if (!automation && !production.length && reports?.use == null) {
    return <p className="app-surface p-5 text-muted-foreground">Настройки задания не указаны</p>;
  }
  return (
    <div className="space-y-4">
      {automation && (
        <Panel title="Автоматизация" icon={Settings2}>
          <dl>
            {typeof job.autoRelease === "boolean" && (
              <Field label="Автовыпуск задания">
                <State enabled={job.autoRelease}>{job.autoRelease ? "Включён" : "Отключён"}</State>
              </Field>
            )}
            {typeof job.autoSendToLine === "boolean" && (
              <Field label="Автоотправка на линию">
                <State enabled={job.autoSendToLine}>{job.autoSendToLine ? "Включена" : "Отключена"}</State>
              </Field>
            )}
          </dl>
        </Panel>
      )}
      {production.length > 0 && (
        <Panel title="Дата производства" icon={Clock3}>
          <Fields rows={production} />
        </Panel>
      )}
      {reports?.use === true && <PartialReports settings={reports} />}
      {reports?.use === false && (
        <Panel title="Частичные отчёты" icon={FileText} state={<State enabled={false}>Отключены</State>} />
      )}
    </div>
  );
}
