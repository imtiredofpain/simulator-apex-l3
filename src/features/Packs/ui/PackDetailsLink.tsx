import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { PATHS } from "@shared/config/pathRoute";
import { cn } from "@shared/lib/utils";

export function PackDetailsLink({
  packId,
  inn,
  children,
  className,
}: {
  packId: string | number;
  inn?: string | null;
  children?: ReactNode;
  className?: string;
}) {
  const query = inn ? `?${new URLSearchParams({ inn })}` : "";
  return (
    <Link
      to={`${PATHS.packs.byId(packId)}${query}`}
      target="_blank"
      rel="noopener noreferrer"
      title={`Открыть пакет #${packId} в новой вкладке`}
      aria-label={`Открыть пакет #${packId} в новой вкладке`}
      onClick={(event) => event.stopPropagation()}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-primary outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {children}
      <ExternalLink className="size-3.5" />
    </Link>
  );
}
