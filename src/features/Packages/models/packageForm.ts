import type { PackageDtoAdvanced, PickerItem } from "../types";
import {
  toCreatePackagePrintTemplateId,
  toUpdatePackagePrintTemplateId,
} from "./printTemplateAssignment.ts";

export function packageDraft(item?: PackageDtoAdvanced) {
  const product: PickerItem | undefined =
    item?.product ??
    (item?.productId ? { id: item.productId, name: "Продукт №" + item.productId } : undefined);
  const template: PickerItem | undefined = item?.printTemplate ?? undefined;
  const units: PickerItem[] = [...(item?.childComponents ?? [])]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((child) => ({
      id: child.childPackageId,
      name: child.childPackageName,
      gtin: child.childPackageGtin,
    }));
  return {
    packageLevel: String(item?.packageLevel ?? ""),
    name: item?.name ?? "",
    gtin: item?.gtin ?? "",
    article: item?.article ?? "",
    product,
    units,
    template,
    emissionMethod: String(item?.emissionMethod ?? ""),
    barcodeTemplate: "",
    scriptExternalId: item?.scriptExternalId ?? "",
    manualBarcodePattern: item?.manualBarcodePattern ?? "",
    manualEmissionPattern: item?.manualEmissionPattern ?? "",
    useBuffer: item?.useBuffer ?? false,
    minBufferSize: String(item?.minBufferSize ?? ""),
  };
}

export type PackageDraft = ReturnType<typeof packageDraft>;

export function validatePackage(form: PackageDraft) {
  if (!form.packageLevel) return "Выберите уровень упаковки.";
  if (!form.name.trim()) return "Укажите наименование упаковки.";
  if (form.name.trim().length > 255) return "Наименование не должно превышать 255 символов.";
  if (form.gtin && !/^\d{14}$/.test(form.gtin)) return "GTIN должен содержать ровно 14 цифр.";
  if (form.article && !/^\d{1,100}$/.test(form.article)) return "Артикул должен содержать до 100 цифр.";
  if (!form.product?.id) return "Выберите продукт.";
  if (!form.emissionMethod) return "Выберите способ эмиссии.";
  if (form.emissionMethod !== "4" && !form.scriptExternalId) return "Выберите скрипт генерации.";
  if (
    form.emissionMethod === "4" &&
    form.useBuffer &&
    (!/^\d+$/.test(form.minBufferSize) || Number(form.minBufferSize) > 2147483647)
  ) {
    return "Укажите целый неотрицательный размер буфера.";
  }
  return "";
}

export function packagePayload(form: PackageDraft, item?: PackageDtoAdvanced) {
  const l4 = form.emissionMethod === "4";
  const useBuffer = l4 && form.useBuffer;
  const ids = form.packageLevel === "25" ? form.units.map((unit) => unit.id) : [];
  const original = packageDraft(item).units;
  // Если состав не менялся, не передаём его повторно. При замене списка API выставляет количество 1.
  const changed = ids.length !== original.length || original.some((unit, i) => ids[i] !== unit.id);
  return {
    packageLevel: Number(form.packageLevel),
    name: form.name.trim(),
    gtin: form.gtin,
    article: form.article || null,
    productId: form.product?.id,
    ...(changed &&
      (form.packageLevel === "25" || item?.packageLevel === 25) && { childComponentIds: ids }),
    emissionMethod: Number(form.emissionMethod),
    scriptExternalId: l4 ? null : form.scriptExternalId,
    useBuffer,
    minBufferSize: useBuffer ? Number(form.minBufferSize) : 0,
    manualBarcodePattern: form.manualBarcodePattern,
    manualEmissionPattern: form.manualEmissionPattern,
    ...(!item && { barcodeTemplateId: form.barcodeTemplate ? Number(form.barcodeTemplate) : null }),
    printTemplateId: item
      ? toUpdatePackagePrintTemplateId(form.template?.id, item.printTemplate?.id)
      : toCreatePackagePrintTemplateId(form.template?.id),
  };
}
