import { CheckCircle2, ChevronRight, CircleAlert, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@shared/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@shared/components/ui/sheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@shared/components/ui/accordion";
import type { AuditLabels } from "../hooks/useAuditLog";
import type { AuditLogItemDto as Event, JsonValue } from "../types";

const timeFormat = new Intl.DateTimeFormat("ru-RU", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export function EventTime({ value }: { value: string }) {
  const time = Date.parse(value);
  return (
    <time className="tabular-nums" dateTime={value}>
      {Number.isFinite(time) ? timeFormat.format(time) : "—"}
    </time>
  );
}

export function ResultBadge({ event }: { event: Event }) {
  const Icon = event.success ? CheckCircle2 : CircleAlert;
  const text = event.success ? "Успешно" : "Ошибка";
  return (
    <span
      title={text}
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium tabular-nums ${
        event.success
          ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
          : "bg-red-500/10 text-red-700 dark:text-red-300"
      }`}
    >
      <Icon className="size-3.5" />
      <span className="sr-only">{text} </span>
      {event.statusCode}
    </span>
  );
}

export function Actor({ event, labels, full }: { event: Event; labels: AuditLabels; full?: boolean }) {
  const color = event.userRole && labels.roles.get(event.userRole)?.replace(/^#/, "");
  return (
    <div className="space-y-1 [overflow-wrap:anywhere]">
      <span className="font-medium">
        {event.userLogin || event.userFullName || (event.userId != null ? `#${event.userId}` : "—")}
      </span>
      {full && event.userLogin && event.userFullName && <p className="text-xs">{event.userFullName}</p>}
      {event.userRole && (
        <p
          className="text-xs text-muted-foreground"
          style={
            color && /^[0-9a-f]{6}$/i.test(color)
              ? { color: `color-mix(in srgb, #${color} 60%, var(--foreground))` }
              : undefined
          }
        >
          {event.userRole}
        </p>
      )}
    </div>
  );
}

function Payload({ value, label }: { value: JsonValue; label: string }) {
  const text = JSON.stringify(value, null, 2);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Скопировано");
    } catch {
      toast.error("Не удалось скопировать данные.");
    }
  };
  return (
    <div className="rounded-lg border border-border/70 bg-muted/40">
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-1 text-xs text-muted-foreground">
        JSON
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Скопировать ${label.toLocaleLowerCase("ru")}`}
          onClick={copy}
        >
          <Copy /> Копировать
        </Button>
      </div>
      <pre className="max-h-80 overflow-auto p-3 text-xs leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
        {text}
      </pre>
    </div>
  );
}

export function AuditLogDetails({ event, labels }: { event: Event; labels: AuditLabels }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:text-foreground"
          aria-label={`Открыть событие #${event.id}`}
        >
          <ChevronRight />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        <SheetHeader className="border-b p-6 pr-12">
          <SheetTitle>Событие #{event.id}</SheetTitle>
          <SheetDescription>
            <EventTime value={event.timestamp} />
          </SheetDescription>
        </SheetHeader>
        <div className="min-w-0 space-y-6 p-6 text-sm [overflow-wrap:anywhere]">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-medium">
              <ResultBadge event={event} />
              {event.success ? "Успешно" : "Ошибка"}
            </div>
            <p className="whitespace-pre-wrap">{event.description || "—"}</p>
          </div>
          <dl className="grid gap-4 sm:grid-cols-2 [&_dt]:mb-1.5 [&_dt]:text-xs [&_dt]:text-muted-foreground">
            <div>
              <dt>Раздел</dt>
              <dd>{labels.sections.get(event.section) ?? event.section}</dd>
            </div>
            <div>
              <dt>Действие</dt>
              <dd>{labels.actions.get(event.action) ?? event.action}</dd>
            </div>
            <div>
              <dt>Пользователь</dt>
              <dd>
                <Actor event={event} labels={labels} full />
              </dd>
            </div>
            <div>
              <dt>Организация</dt>
              <dd>{event.organizationName || "—"}</dd>
            </div>
            {event.operation != null && (
              <div className="sm:col-span-2">
                <dt>Операция</dt>
                <dd className="font-mono text-xs">{event.operation}</dd>
              </div>
            )}
          </dl>
          {(event.request != null || event.response != null) && (
            <Accordion type="multiple" className="border-t">
              {(["request", "response"] as const).map((field) => {
                const label = field === "request" ? "Запрос" : "Ответ";
                return (
                  event[field] != null && (
                    <AccordionItem key={field} value={field}>
                      <AccordionTrigger>{label}</AccordionTrigger>
                      <AccordionContent>
                        <Payload label={label} value={event[field]} />
                      </AccordionContent>
                    </AccordionItem>
                  )
                );
              })}
            </Accordion>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
