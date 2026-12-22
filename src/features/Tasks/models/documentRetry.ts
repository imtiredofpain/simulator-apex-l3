import type { JobDocumentItem } from "../admin/types";

export function retryDisabledReason(item: Pick<JobDocumentItem, "group" | "retryAt" | "isSuccess">) {
  if (item.isSuccess) return "Документ уже обработан успешно";
  switch (item.group) {
    case "Active":
      return item.retryAt ? null : "Документ уже в очереди без задержки";
    case "Failed":
    case "NeedsAttention":
      return null;
    case "Draft":
      return "Черновик ещё не передан в обработку";
    case "Cancelled":
      return "Документ отменён";
    default:
      return "Повтор недоступен для этого документа";
  }
}
