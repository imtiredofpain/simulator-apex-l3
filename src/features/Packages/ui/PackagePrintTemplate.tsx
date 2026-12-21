import { Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@shared/components/ui/dialog";
import type { PrintTemplate } from "../types";

export function PackagePrintTemplate({
  template,
  canView,
}: {
  template: PrintTemplate;
  canView: boolean;
}) {
  const name = (template.name || "№" + template.id) + (template.isActive ? "" : " · Неактивен");
  if (!canView) return name;
  return (
    <Dialog>
      <DialogTrigger className="inline-flex max-w-full items-center gap-2 text-left underline underline-offset-4">
        <Printer className="size-4 shrink-0" />
        {name}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-5 [overflow-wrap:anywhere]">{name}</DialogTitle>
          <DialogDescription>Шаблон печати №{template.id}</DialogDescription>
        </DialogHeader>
        {template.description && (
          <p className="text-sm [overflow-wrap:anywhere]">{template.description}</p>
        )}
        {!!template.variants?.length && (
          <ul className="divide-y divide-border text-sm">
            {template.variants.map((variant) => (
              <li key={variant.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span className="[overflow-wrap:anywhere]">
                  {[variant.type, variant.driverCode, variant.language].filter(Boolean).join(" · ") ||
                    "Вариант №" + variant.id}
                </span>
                <span className="text-muted-foreground">
                  {variant.isActive ? "Активен" : "Неактивен"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
