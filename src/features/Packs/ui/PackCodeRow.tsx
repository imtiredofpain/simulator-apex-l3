import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { PATHS } from "@shared/config/pathRoute";
import { dateTime, Field } from "../details/components";
import type { PackInformation } from "../details/types";
import { PackDetailsLink } from "./PackDetailsLink";

export function PackCodeRow({
  pack,
  inJob,
  canViewPackages,
  children,
}: {
  pack: PackInformation;
  inJob: boolean;
  canViewPackages: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  return (
    <>
      <tr className="transition-colors hover:bg-muted/20">
        <td data-label="Код маркировки" className="max-w-96 px-5 py-4">
          <PackDetailsLink
            packId={pack.id}
            inn={pack.inn}
            className="max-w-full justify-start text-left"
          >
            <span className="break-all font-mono text-xs font-medium leading-relaxed">
              {pack.code?.ic || `Пакет #${pack.id}`}
            </span>
          </PackDetailsLink>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="font-mono">#{pack.id}</span>
            {inJob ? (
              <button
                type="button"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm text-primary hover:underline"
                aria-expanded={open}
                aria-controls={open ? detailsId : undefined}
                onClick={() => setOpen(!open)}
              >
                <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
                Упаковка #{pack.packageId}
              </button>
            ) : (
              pack.reservedForJobId !== null && <span>Задание #{pack.reservedForJobId}</span>
            )}
          </div>
        </td>
        {children}
      </tr>
      {open && (
        <tr className="bg-muted/25">
          <td colSpan={7} id={detailsId} className="px-5 py-3">
            <dl className="reveal grid gap-x-5 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Шаблон упаковки">
                {canViewPackages ? (
                  <Link
                    to={PATHS.packages.byId(pack.packageId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary hover:underline"
                  >
                    #{pack.packageId} <ExternalLink className="size-3.5" />
                  </Link>
                ) : (
                  `#${pack.packageId}`
                )}
              </Field>
              <Field label="Родительский пакет">
                {pack.parentId != null ? (
                  <PackDetailsLink packId={pack.parentId} inn={pack.inn}>
                    #{pack.parentId}
                  </PackDetailsLink>
                ) : (
                  "Нет"
                )}
              </Field>
              <Field label="Вложенных пакетов">{pack.childrenCount}</Field>
              <Field label="Резерв задания">#{pack.reservedForJobId}</Field>
              <Field label="Произведён">{dateTime(pack.code?.productionTime)}</Field>
              <Field label="Годен до">{dateTime(pack.code?.expirationTime)}</Field>
              <Field label="Нетто, г">{pack.code?.netto}</Field>
              <Field label="Срок действия кода">{dateTime(pack.code?.codeExpiryDate)}</Field>
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}
