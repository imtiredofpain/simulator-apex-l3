import { badgeVariants } from "@shared/components/ui/badge";
import { cn } from "@shared/lib/utils";

interface TaskStatusBadgeProps {
  label: string;
  color?: string;
}

export default function TaskStatusBadge({ label, color }: TaskStatusBadgeProps) {
  const accent = color ? `#${color.replace(/^#/, "")}` : undefined;

  return (
    <span
      className={cn(
        badgeVariants({ variant: "outline" }),
        "max-w-full gap-2 py-1 text-sm font-medium tracking-normal",
      )}
      style={
        accent
          ? { backgroundColor: `${accent}1a`, borderColor: `${accent}66` }
          : undefined
      }
    >
      {accent && (
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: accent }}
        />
      )}
      {label}
    </span>
  );
}
