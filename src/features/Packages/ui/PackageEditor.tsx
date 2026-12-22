import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Barcode, Boxes, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { useQueryScripts } from "@features/CodeGeneration/hooks/useQueryScripts";
import { ReadState } from "@features/Packs/details/components";
import { endpoints } from "@shared/api/endpoints";
import extractApiError from "@shared/api/extractApiError";
import { apiClientInn } from "@shared/api/httpInn";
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
import { Switch } from "@shared/components/ui/switch";
import { PATHS } from "@shared/config/pathRoute";
import { usePackageTemplates, useQueryPackage } from "../hooks/useQueryPackage";
import {
  packageDraft,
  packagePayload,
  validatePackage,
  type PackageDraft,
} from "../models/packageForm";
import type { PackageDtoAdvanced } from "../types";
import { PackageAccess, type PackageRights } from "./PackageAccess";
import { PackagePicker } from "./PackagePicker";

function Field({
  label,
  htmlFor,
  children,
  required,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </label>
      {children}
    </div>
  );
}

function PackageForm({ item, rights }: { item?: PackageDtoAdvanced; rights: PackageRights }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(() => packageDraft(item));
  const [validation, setValidation] = useState("");
  const levels = useEnum<EnumUnit>({ name: "package-levels" });
  const emission = useEnum<EnumUnit>({ name: "emission-method" });
  const templates = usePackageTemplates(
    item ? undefined : form.product?.productGroup,
    form.packageLevel,
  );
  const usesScript = !!form.emissionMethod && form.emissionMethod !== "4";
  const scripts = useQueryScripts({ enabled: usesScript && rights.scripts, poll: false });
  const available =
    scripts.data?.data.filter(
      (script) =>
        script.externalId &&
        (script.isActive !== false || script.externalId === item?.scriptExternalId),
    ) ?? [];
  const back = () =>
    navigate(
      item
        ? PATHS.packages.byId(item.id)
        : { pathname: PATHS.packages.main, search: location.state?.listSearch },
      { replace: true, state: location.state },
    );
  const save = useMutation({
    mutationFn: (body: ReturnType<typeof packagePayload>) =>
      item
        ? endpoints.packages.update.call(apiClientInn, { params: { id: item.id }, body })
        : endpoints.packages.create.call(apiClientInn, { body }),
    onSuccess: () => {
      toast.success(item ? "Изменения сохранены" : "Упаковка создана");
      back();
    },
  });
  const change = (patch: Partial<PackageDraft>) => {
    setValidation("");
    if (save.isError) save.reset();
    setForm((previous) => ({ ...previous, ...patch }));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (save.isPending) return;
    const message = validatePackage(form);
    setValidation(message);
    if (!message) save.mutate(packagePayload(form, item));
  };
  const error = validation || (save.isError && extractApiError(save.error).message);
  const textField = (
    key:
      | "name"
      | "gtin"
      | "article"
      | "manualBarcodePattern"
      | "manualEmissionPattern"
      | "minBufferSize",
    label: string,
    required = false,
    maxLength = 255,
    numeric = false,
  ) => (
    <Field label={label} htmlFor={key} required={required}>
      <Input
        id={key}
        inputMode={numeric ? "numeric" : "text"}
        maxLength={maxLength}
        value={form[key]}
        aria-required={required}
        onChange={(event) => change({ [key]: event.target.value })}
      />
    </Field>
  );
  const enumSelect = (key: "packageLevel" | "emissionMethod", label: string, query: typeof levels) => (
    <Field htmlFor={key} label={label} required>
      <Select
        value={form[key]}
        onValueChange={(value) => {
          if (value) change({ [key]: value, ...(key === "packageLevel" && { barcodeTemplate: "" }) });
        }}
      >
        <SelectTrigger id={key} aria-required className="w-full">
          <SelectValue placeholder={query.isPending ? "Загрузка…" : "Выберите из списка"} />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(query.data?.data ?? {}).map(([id, option]) => (
            <SelectItem value={id} key={id}>
              {key === "packageLevel" ? (
                <PackLevelLabel level={id} plain>
                  {[option.description, option.name].filter(Boolean).join(" · ")}
                </PackLevelLabel>
              ) : (
                option.description || option.name
              )}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {query.isError && (
        <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
          Загрузить справочник повторно
        </Button>
      )}
    </Field>
  );

  return (
    <SimplePage
      titleSubject={item?.name}
      title={item ? "Редактирование упаковки" : "Создание упаковки"}
      headerAction={
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" disabled={save.isPending} onClick={back}>
            Отмена
          </Button>
          <Button
            form="package-form"
            type="submit"
            size="sm"
            variant="submit"
            disabled={save.isPending || templates.isFetching || levels.isPending || emission.isPending}
          >
            {save.isPending ? <Loader2 className="animate-spin" /> : <Save />}Сохранить
          </Button>
        </div>
      }
      contentComponent={
        <form onSubmit={submit} id="package-form" className="min-w-0 space-y-4">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <fieldset disabled={save.isPending} className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
            <section className="app-surface min-w-0 space-y-5 p-5">
              <h2 className="flex items-center gap-2 border-b border-border/70 pb-4 font-semibold">
                <Boxes className="size-4 text-muted-foreground" />
                Основная информация
              </h2>
              {enumSelect("packageLevel", "Уровень упаковки", levels)}
              {textField("name", "Наименование", true)}
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                {textField("gtin", "GTIN / Номер", false, 14, true)}
                {textField("article", "Артикул", false, 100, true)}
              </div>
              <Field label="Продукт" required>
                <PackagePicker
                  kind="product"
                  label="Продукт"
                  placeholder="Выберите продукт"
                  selected={form.product ? [form.product] : []}
                  onChange={(items) => change({ product: items[0], barcodeTemplate: "" })}
                />
              </Field>
              {form.packageLevel === "25" && (
                <Field label="Дочерние упаковки">
                  <PackagePicker
                    kind="units"
                    label="Дочерние упаковки"
                    placeholder="Выберите упаковки UNIT"
                    excludeId={item?.id}
                    selected={form.units}
                    onChange={(units) => change({ units })}
                  />
                  {item?.childComponents?.some((unit) => unit.quantity > 1) && (
                    <p className="text-xs text-muted-foreground">
                      При изменении состава в набор войдёт по одной единице каждой выбранной упаковки.
                    </p>
                  )}
                </Field>
              )}
            </section>
            <section className="app-surface min-w-0 space-y-5 p-5">
              <h2 className="flex items-center gap-2 border-b border-border/70 pb-4 font-semibold">
                <Barcode className="size-4 text-muted-foreground" />
                Эмиссия и печать
              </h2>
              {enumSelect("emissionMethod", "Способ эмиссии", emission)}
              {usesScript && !rights.scripts && (
                <p className="text-sm text-muted-foreground">
                  Для выбора скрипта требуется право просмотра генерации кодов.
                </p>
              )}
              {usesScript && rights.scripts && (
                <Field htmlFor="script" label="Скрипт генерации" required>
                  <Select
                    value={form.scriptExternalId}
                    onValueChange={(value) => {
                      if (value) change({ scriptExternalId: value });
                    }}
                  >
                    <SelectTrigger id="script" className="w-full">
                      <SelectValue placeholder={scripts.isPending ? "Загрузка…" : "Выберите скрипт"} />
                    </SelectTrigger>
                    <SelectContent>
                      {form.scriptExternalId &&
                        !available.some((script) => script.externalId === form.scriptExternalId) && (
                          <SelectItem value={form.scriptExternalId}>{form.scriptExternalId}</SelectItem>
                        )}
                      {available.map((script) => (
                        <SelectItem key={script.externalId} value={script.externalId!}>
                          {script.name} · v{script.version}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {scripts.isError ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void scripts.refetch()}
                    >
                      Повторить загрузку скриптов
                    </Button>
                  ) : (
                    !scripts.isPending &&
                    !available.length && (
                      <span className="text-xs text-muted-foreground">
                        Нет доступных скриптов генерации.
                      </span>
                    )
                  )}
                </Field>
              )}
              {!item && !!templates.data?.length && (
                <Field htmlFor="barcode" label="Шаблон штрихкода">
                  <Select
                    value={form.barcodeTemplate || "none"}
                    onValueChange={(value) =>
                      change({ barcodeTemplate: value === "none" ? "" : value })
                    }
                  >
                    <SelectTrigger id="barcode" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Не задан</SelectItem>
                      {templates.data.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {t.name} · {t.description}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
              {templates.isError && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void templates.refetch()}
                >
                  Повторить загрузку шаблонов штрихкода
                </Button>
              )}
              {item && (
                <>
                  {textField("manualBarcodePattern", "Паттерн СИ")}
                  {textField("manualEmissionPattern", "Паттерн эмиссии")}
                </>
              )}
              <Field label="Шаблон печати">
                {rights.printTemplates ? (
                  <PackagePicker
                    kind="template"
                    label="Шаблон печати"
                    placeholder="Не задан"
                    selected={form.template ? [form.template] : []}
                    onChange={(items) => change({ template: items[0] })}
                  />
                ) : (
                  <Input
                    disabled
                    value={form.template?.name || "Не задан"}
                    aria-label="Шаблон печати"
                  />
                )}
              </Field>
              {form.emissionMethod === "4" && (
                <>
                  <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-5">
                    <label htmlFor="buffer" className="text-sm font-medium">
                      Автопополнение буфера
                    </label>
                    <Switch
                      id="buffer"
                      checked={form.useBuffer}
                      onCheckedChange={(useBuffer) => change({ useBuffer })}
                    />
                  </div>
                  {form.useBuffer &&
                    textField("minBufferSize", "Минимальный размер буфера", true, 10, true)}
                </>
              )}
            </section>
          </fieldset>
        </form>
      }
    />
  );
}

function Editor({ rights }: { rights: PackageRights }) {
  const { id } = useParams();
  const query = useQueryPackage(id);
  if (!id) return <PackageForm rights={rights} />;
  return (
    <ReadState query={query} empty={!query.data}>
      {query.data && <PackageForm key={id} item={query.data} rights={rights} />}
    </ReadState>
  );
}

export default function PackageEditor() {
  return <PackageAccess editor>{(rights) => <Editor rights={rights} />}</PackageAccess>;
}
