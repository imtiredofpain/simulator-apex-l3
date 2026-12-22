import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Check,
  Clipboard,
  FileJson,
  FileText,
  History,
  Info,
  Layers,
  RefreshCw,
  ScanLine,
} from "lucide-react";
import { toast } from "sonner";
import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import useEnum from "@shared/api/hooks/enums/useEnum";
import type { EnumUnit } from "@shared/api/hooks/enums/types";
import { SimplePage } from "@shared/components/SimplePage";
import { Button } from "@shared/components/ui/button";
import { Badge } from "@shared/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@shared/components/ui/tabs";
import { PATHS } from "@shared/config/pathRoute";
import { packLevel } from "@shared/lib/packLevel";
import { PackLevelIcon, PackLevelLabel } from "@shared/components/PackLevel";
import { dateTime, Field, ReadState, StatusBadge } from "../details/components";
import { usePackInformation, usePackRelatedEntity } from "../details/queries";
import type { PackContext, PackInformation } from "../details/types";
import { PackChildren } from "../details/PackChildren";
import { PackDocuments, PackHistory } from "../details/PackActivity";
import { PackDetailsLink } from "./PackDetailsLink";

function PackDetail() {
  const { id = "" } = useParams<{ id: string }>();
  const [search] = useSearchParams();
  const selectedInn = useSelectedInn();
  const inn = search.get("inn") || selectedInn;
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0)
    return (
      <SimplePage
        title="Пакет не найден"
        contentComponent={
          <p className="text-sm text-muted-foreground">
            Некорректный ID пакета.
          </p>
        }
      />
    );
  if (!inn)
    return (
      <SimplePage
        title={`Пакет #${id}`}
        contentComponent={
          <p className="text-sm text-muted-foreground">
            Выберите организацию для просмотра пакета.
          </p>
        }
      />
    );
  return (
    <PackInformationPage
      key={`${inn}:${id}`}
      context={{ packId: String(Number(id)), inn }}
    />
  );
}

function PackInformationPage({ context }: { context: PackContext }) {
  const query = usePackInformation(context);
  const queryClient = useQueryClient();
  const { data: { data: statuses } = {} } = useEnum<
    EnumUnit<{ color: string }>
  >({ name: "pack-status" });
  const { data: { data: productionStatuses } = {} } = useEnum<
    EnumUnit<{ color: string }>
  >({ name: "production-pack-status" });
  const { data: { data: levels } = {} } = useEnum<EnumUnit>({
    name: "package-levels",
  });
  const pack = query.data;
  const level = pack ? packLevel(pack.packageLevel) : undefined;
  const levelLabel = pack
    ? levels?.[String(pack.packageLevel)]?.description || level?.label
    : "";
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pack?.code?.ic || "");
      setCopied(true);
      toast.success("Код скопирован");
    } catch {
      toast.error("Не удалось скопировать код");
    }
  };
  return (
    <SimplePage
      title={
        <div className="flex items-center gap-3">
          <PackLevelIcon level={pack?.packageLevel ?? 0} className="size-6" />
          <span>
            Пакет{" "}
            <span className="text-muted-foreground">#{context.packId}</span>
          </span>
        </div>
      }
      contentComponent={
        <div className="space-y-5">
          <ReadState query={query}>
            {pack && (
              <>
                <section className="overflow-hidden rounded-2xl border border-border/70 bg-card/70">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-primary/5 px-5 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <PackLevelLabel level={pack.packageLevel}>
                        {level?.name} · {levelLabel}
                      </PackLevelLabel>
                      <StatusBadge value={pack.status} values={statuses} />
                      <span className="text-xs text-muted-foreground">
                        Производство:
                      </span>
                      <StatusBadge
                        value={pack.productionStatus}
                        values={productionStatuses}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={query.isFetching}
                      onClick={() =>
                        void queryClient.invalidateQueries({
                          queryKey: [
                            "pack-details",
                            context.inn,
                            context.packId,
                          ],
                        })
                      }
                    >
                      <RefreshCw
                        className={query.isFetching ? "animate-spin" : ""}
                      />
                      Обновить
                    </Button>
                  </div>
                  <div className="flex items-start gap-3 px-5 py-5">
                    <ScanLine className="mt-1 size-5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-muted-foreground">
                        Идентификационный код
                      </p>
                      <p className="mt-2 break-all font-mono text-base leading-relaxed">
                        {pack.code?.ic || "Код не задан"}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      aria-label="Скопировать код пакета"
                      title="Скопировать код"
                      disabled={!pack.code?.ic}
                      onClick={() => void copy()}
                    >
                      {copied ? <Check /> : <Clipboard />}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border/60 px-5 py-3 text-sm">
                    <span className="text-muted-foreground">
                      ИНН{" "}
                      <span className="ml-1 font-mono text-foreground">
                        {pack.inn}
                      </span>
                    </span>
                    <span className="text-muted-foreground">
                      Создан{" "}
                      <span className="ml-1 text-foreground">
                        {dateTime(pack.createdAt)}
                      </span>
                    </span>
                    <span className="text-muted-foreground">
                      Вложений{" "}
                      <span className="ml-1 font-medium text-foreground">
                        {pack.childrenCount.toLocaleString("ru-RU")}
                      </span>
                    </span>
                  </div>
                </section>

                <Tabs defaultValue="overview" className="w-full">
                  <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted/50 p-1">
                    <TabsTrigger value="overview" className="flex-none px-3">
                      <Info />
                      Информация
                    </TabsTrigger>
                    <TabsTrigger value="children" className="flex-none px-3">
                      <Layers />
                      Вложения
                      <Badge variant="outline" className="ml-1">
                        {pack.childrenCount.toLocaleString("ru-RU")}
                      </Badge>
                    </TabsTrigger>
                    <TabsTrigger value="documents" className="flex-none px-3">
                      <FileText />
                      Документы
                    </TabsTrigger>
                    <TabsTrigger value="history" className="flex-none px-3">
                      <History />
                      История изменений
                    </TabsTrigger>
                    <TabsTrigger value="raw" className="flex-none px-3">
                      <FileJson />
                      Исходные данные
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="overview" className="mt-2">
                    <PackOverview
                      pack={pack}
                      context={context}
                      levelLabel={levelLabel}
                    />
                  </TabsContent>
                  <TabsContent value="children" tabTitle="Вложения" className="mt-2">
                    <PackChildren
                      context={context}
                      total={pack.childrenCount}
                    />
                  </TabsContent>
                  <TabsContent value="documents" tabTitle="Документы" className="mt-2">
                    <PackDocuments context={context} />
                  </TabsContent>
                  <TabsContent value="history" tabTitle="История изменений" className="mt-2">
                    <PackHistory context={context} />
                  </TabsContent>
                  <TabsContent value="raw" tabTitle="Исходные данные" className="mt-2">
                    <pre className="max-h-[65vh] overflow-auto rounded-2xl border border-border/70 bg-muted/15 p-5 text-xs leading-relaxed">
                      {JSON.stringify(pack, null, 2)}
                    </pre>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </ReadState>
        </div>
      }
    />
  );
}

function PackOverview({
  pack,
  context,
  levelLabel,
}: {
  pack: PackInformation;
  context: PackContext;
  levelLabel?: string;
}) {
  const template = usePackRelatedEntity(
    context.inn,
    "v1/package",
    pack.packageId,
  );
  const job = usePackRelatedEntity(
    context.inn,
    "v1/jobs",
    pack.reservedForJobId,
  );
  const jobData =
    job.data?.job && typeof job.data.job === "object"
      ? (job.data.job as Record<string, unknown>)
      : job.data;
  const templateName =
    typeof template.data?.name === "string"
      ? template.data.name
      : `Упаковка #${pack.packageId}`;
  const jobName =
    typeof jobData?.jobNumber === "string"
      ? jobData.jobNumber
      : `Задание #${pack.reservedForJobId}`;
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="app-surface p-5">
        <h2 className="mb-4 flex items-center gap-2 font-semibold">
          <Box className="size-4 text-primary" />
          Упаковка и связи
        </h2>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Field label="ID пакета" mono>
            {pack.id}
          </Field>
          <Field label="Уровень упаковки">
            <PackLevelLabel level={pack.packageLevel} plain>{levelLabel}</PackLevelLabel>
          </Field>
          <Field label="ИНН" mono>
            {pack.inn}
          </Field>
          <Field label="Дата создания">{dateTime(pack.createdAt)}</Field>
          <Field label="Шаблон упаковки">
            <Link
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
              to={PATHS.packages.byId(pack.packageId)}
            >
              {templateName}
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              ID {pack.packageId}
              {template.isError ? " · название недоступно" : ""}
            </p>
          </Field>
          <Field label="Родительский пакет">
            {pack.parentId !== null ? (
              <PackDetailsLink packId={pack.parentId} inn={context.inn}>
                #{pack.parentId}
              </PackDetailsLink>
            ) : (
              "Без родителя"
            )}
          </Field>
          <Field label="Зарезервирован для задания">
            {pack.reservedForJobId !== null ? (
              <>
                <Link
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                  to={PATHS.tasks.byId(pack.reservedForJobId)}
                >
                  {jobName}
                </Link>
                <p className="mt-1 text-xs text-muted-foreground">
                  ID {pack.reservedForJobId}
                  {job.isError ? " · название недоступно" : ""}
                </p>
              </>
            ) : (
              "Не зарезервирован"
            )}
          </Field>
          <Field label="Дочерние пакеты">
            {pack.childrenCount.toLocaleString("ru-RU")}
          </Field>
        </dl>
      </section>
      <section className="app-surface p-5">
        <h2 className="mb-4 flex items-center gap-2 font-semibold">
          <ScanLine className="size-4 text-primary" />
          Код маркировки
        </h2>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Field label="GTIN" mono>
            {pack.code?.gtin || "—"}
          </Field>
          <Field label="Серийный номер (SN)" mono>
            {pack.code?.sn || "—"}
          </Field>
          <Field label="Номер партии">{pack.code?.lotNumber || "—"}</Field>
          <Field label="Вес нетто">
            {pack.code?.netto !== null && pack.code?.netto !== undefined
              ? `${pack.code.netto.toLocaleString("ru-RU")} г`
              : "—"}
          </Field>
          <Field label="Дата производства">
            {dateTime(pack.code?.productionTime)}
          </Field>
          <Field label="Срок годности">
            {dateTime(pack.code?.expirationTime)}
          </Field>
          <Field label="Срок действия кода">
            {dateTime(pack.code?.codeExpiryDate)}
          </Field>
        </dl>
      </section>
    </div>
  );
}

export { PackDetail };
