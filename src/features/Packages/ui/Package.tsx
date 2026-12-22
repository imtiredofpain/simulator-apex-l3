import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Copy, FileJson, Info, ScanBarcode, SquarePen } from "lucide-react";
import { toast } from "sonner";
import { useQueryScripts } from "@features/CodeGeneration/hooks/useQueryScripts";
import { Field, ReadState } from "@features/Packs/details/components";
import { MarkingCodes } from "@features/Packs/ui/PacksList";
import { PATHS } from "@shared/config/pathRoute";
import { PackLevelIcon, PackLevelLabel } from "@shared/components/PackLevel";
import { SimplePage } from "@shared/components/SimplePage";
import { Button } from "@shared/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@shared/components/ui/tabs";
import type { EnumUnit } from "@shared/api/hooks/enums/types";
import useEnum from "@shared/api/hooks/enums/useEnum";
import { useQueryPackage } from "../hooks/useQueryPackage";
import type { PackageDtoAdvanced } from "../types";
import { PackagePrintTemplate } from "./PackagePrintTemplate";
import { PackageAccess, type PackageRights } from "./PackageAccess";

function CopyValue({ value, label }: { value: string | null; label: string }) {
  if (!value) return "—";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(label + " скопирован");
    } catch {
      toast.error("Не удалось скопировать значение");
    }
  };
  return (
    <span className="inline-flex max-w-full items-center gap-2">
      <span className="min-w-0">{value}</span>
      <Button size="xs" variant="ghost" aria-label={"Скопировать " + label} onClick={copy}>
        <Copy />
      </Button>
    </span>
  );
}

function PackageInfo({ item, rights }: { item: PackageDtoAdvanced; rights: PackageRights }) {
  const { state: historyState } = useLocation();
  const levels = useEnum<EnumUnit>({ name: "package-levels" });
  const emission = useEnum<EnumUnit>({ name: "emission-method" });
  const templates = useEnum<EnumUnit>({ name: "barcode-template" });
  const groups = useEnum<EnumUnit>({ name: "product-groups" });
  const scripts = useQueryScripts({ enabled: rights.scripts && !!item.scriptExternalId, poll: false });
  const script = scripts.data?.data.find((value) => value.externalId === item.scriptExternalId);
  const product = item.product;
  const productTitle = product
    ? [product.gtin, product.name].filter(Boolean).join(" · ")
    : "№" + item.productId;
  const level = levels.data?.data[item.packageLevel];
  const buffer = item.currentBuffer ?? item.currentBufferSize;
  const template = item.printTemplate;
  const enumLabel = (option: EnumUnit | undefined, id: number) =>
    option?.description || option?.name || id;
  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <section className="app-surface min-w-0 p-5">
        <h2 className="mb-4 font-semibold">Основная информация</h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          <Field label="Наименование">{item.name}</Field>
          <Field label="Уровень упаковки">
            <PackLevelLabel level={item.packageLevel} title={level?.description}>
              {level?.name}
            </PackLevelLabel>
          </Field>
          <Field label="GTIN / Номер" mono>
            <CopyValue value={item.gtin} label="GTIN" />
          </Field>
          <Field label="Артикул" mono>
            <CopyValue value={item.article} label="артикул" />
          </Field>
          <Field label="Способ эмиссии">
            {enumLabel(emission.data?.data[item.emissionMethod], item.emissionMethod)}
          </Field>
          <Field label="Шаблон">
            {enumLabel(templates.data?.data[item.barcodeTemplate], item.barcodeTemplate)}
          </Field>
          <Field label="Паттерн СИ" mono>
            {item.manualBarcodePattern || "—"}
          </Field>
          <Field label="Паттерн эмиссии" mono>
            {item.manualEmissionPattern || "—"}
          </Field>
          <Field label="Шаблон печати">
            {template ? (
              <PackagePrintTemplate template={template} canView={rights.printTemplates} />
            ) : (
              "—"
            )}
          </Field>
          {item.scriptExternalId && (
            <Field label="Скрипт генерации">{script?.name ?? item.scriptExternalId}</Field>
          )}
        </dl>
      </section>
      <div className="min-w-0 space-y-4">
        <section className="app-surface p-5">
          <h2 className="mb-4 font-semibold">Продукт</h2>
          <dl className="space-y-2">
            <Field label="GTIN и наименование">
              {rights.products && (product?.id || item.productId) ? (
                <Link
                  className="underline underline-offset-4"
                  to={PATHS.products.byId(product?.id ?? item.productId)}
                >
                  {productTitle}
                </Link>
              ) : (
                productTitle
              )}
            </Field>
            <Field label="Товарная группа">
              {product ? enumLabel(groups.data?.data[product.productGroup], product.productGroup) : "—"}
            </Field>
          </dl>
        </section>
        <section className="app-surface p-5">
          <h2 className="mb-4 flex items-center justify-between gap-2 font-semibold">
            Буфер
            <span className="text-sm font-normal text-muted-foreground">
              {item.useBuffer ? "Включён" : "Выключен"}
            </span>
          </h2>
          <dl className="grid grid-cols-2 gap-3">
            <Field label="Мин. размер">{item.minBufferSize?.toLocaleString("ru-RU")}</Field>
            <Field label="Текущий буфер">
              {buffer != null && buffer >= 0 ? buffer.toLocaleString("ru-RU") : "—"}
            </Field>
          </dl>
        </section>
      </div>
      {!!item.childComponents?.length && (
        <section className="app-surface min-w-0 p-5 xl:col-span-2">
          <h2 className="mb-4 font-semibold">Дочерние упаковки</h2>
          <ul className="divide-y divide-border text-sm">
            {item.childComponents.map((child) => (
              <li key={child.childPackageId} className="flex items-center justify-between gap-4 py-3">
                <Link
                  className="break-words underline-offset-4 hover:underline"
                  state={historyState}
                  to={PATHS.packages.byId(child.childPackageId)}
                >
                  {child.childPackageName}
                </Link>
                <span className="shrink-0 text-muted-foreground">{child.quantity} шт.</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function PackageDetails({ rights, inn }: { rights: PackageRights; inn: string }) {
  const { id } = useParams();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const query = useQueryPackage(id);
  const item = query.data;
  const tab = params.get("tab");
  return (
    <SimplePage
      titleSubject={item?.name}
      title={
        item ? (
          <>
            <PackLevelIcon level={item.packageLevel} className="size-6" />
            {item.name}
          </>
        ) : (
          "Упаковка"
        )
      }
      headerAction={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to={{ pathname: PATHS.packages.main, search: location.state?.listSearch }}>
              <ArrowLeft />К списку
            </Link>
          </Button>
          {rights.manage && item && (
            <Button asChild size="sm" variant="submit">
              <Link to={PATHS.packages.edit(item.id)} state={location.state}>
                <SquarePen />
                Редактировать
              </Link>
            </Button>
          )}
        </div>
      }
      contentComponent={
        <ReadState query={query} empty={!item}>
          {item && (
            <Tabs
              value={tab === "raw" || (tab === "codes" && rights.codes) ? tab : "info"}
              onValueChange={(value) => {
                const next = new URLSearchParams(params);
                if (value === "info") next.delete("tab");
                else next.set("tab", value);
                setParams(next, { replace: true, state: location.state });
              }}
            >
              <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted/50 p-1">
                <TabsTrigger className="flex-none px-3" value="info">
                  <Info />
                  Информация
                </TabsTrigger>
                {rights.codes && (
                  <TabsTrigger aria-label="Коды маркировки" className="flex-none px-3" value="codes">
                    <ScanBarcode />
                    <span>
                      Коды<span className="hidden sm:inline"> маркировки</span>
                    </span>
                  </TabsTrigger>
                )}
                <TabsTrigger className="flex-none px-3" value="raw">
                  <FileJson />
                  JSON
                </TabsTrigger>
              </TabsList>
              <TabsContent className="mt-2" value="info">
                <PackageInfo item={item} rights={rights} />
              </TabsContent>
              {rights.codes && (
                <TabsContent className="mt-2 min-w-0" value="codes" tabTitle="Коды маркировки">
                  <MarkingCodes key={item.id} inn={inn} packageId={item.id} />
                </TabsContent>
              )}
              <TabsContent className="mt-2 min-w-0" value="raw" tabTitle="JSON">
                <pre className="app-surface max-w-full overflow-auto p-5 text-xs leading-5">
                  {JSON.stringify(item, null, 2)}
                </pre>
              </TabsContent>
            </Tabs>
          )}
        </ReadState>
      }
    />
  );
}

export default function PackagePage() {
  return <PackageAccess>{(rights, inn) => <PackageDetails rights={rights} inn={inn} />}</PackageAccess>;
}
