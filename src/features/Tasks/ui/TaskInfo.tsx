import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function Panel({ title, icon: Icon, children, state }: {
  title: ReactNode;
  icon?: LucideIcon;
  children?: ReactNode;
  state?: ReactNode;
}) {
  return (
    <section className="app-surface @container min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-muted/40 px-4 py-3.5 sm:px-5">
        <h2 className="flex items-center gap-2.5 text-[17px] font-semibold">
          {Icon && <Icon aria-hidden className="size-[18px] shrink-0 text-primary" />}
          {title}
        </h2>
        {state}
      </div>
      {children && <div className="border-t px-4 sm:px-5">{children}</div>}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  if (children == null || children === "") return null;
  return (
    <div className="grid min-w-0 items-baseline gap-x-5 gap-y-1 border-b border-border/60 py-3 text-[15px] leading-snug last:border-0 @min-[26rem]:grid-cols-[min(42%,18rem)_1fr]">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 font-medium tabular-nums [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
