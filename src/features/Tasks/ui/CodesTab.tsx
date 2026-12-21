import { useMutation } from "@tanstack/react-query";
import { ChevronDown, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import type { CodesFilters } from "@features/Packs/search/model";
import { MarkingCodes } from "@features/Packs/ui/PacksList";
import { endpoints, http } from "@shared/api/endpoints";
import type { EnumUnit } from "@shared/api/hooks/enums/types";
import useEnum from "@shared/api/hooks/enums/useEnum";
import { Button } from "@shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@shared/components/ui/dropdown-menu";
import { downloadBlobFile, getFileNameFromContentDisposition } from "@shared/lib/downloadBlobFile";
import { codesExportQuery } from "../models/codesExport";

function ExportCodesButton({
  jobId,
  inn,
  filters,
}: {
  jobId: number;
  inn: string;
  filters: CodesFilters;
}) {
  const formats = useEnum<EnumUnit>({ name: "code-export-format" });
  const options = Object.entries(formats.data?.data ?? {}).filter(([key]) => /^\d+$/.test(key));
  const download = useMutation({
    mutationFn: async ({ format, extension }: { format: number; extension: string }) => {
      const { data, headers } = await http.get<Blob>(
        endpoints.tasks.codesExport.url({ id: jobId }, codesExportQuery(format, filters)),
        { headers: { Inn: inn }, responseType: "blob" },
      );
      const timestamp = new Date().toISOString().slice(0, 19).replace("T", "_").replaceAll(":", "-");
      const filename = getFileNameFromContentDisposition(
        headers["content-disposition"],
        `codes_${jobId}_${timestamp}.${extension.toLowerCase()}`,
      );
      downloadBlobFile(data, filename);
    },
    retry: false,
    onError: () => toast.error("Не удалось скачать коды задания. Повторите попытку."),
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" disabled={download.isPending}>
          {download.isPending ? <Loader2 className="animate-spin" /> : <Download />}
          {download.isPending ? "Скачивание…" : "Скачать коды"}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <p className="px-2 py-1.5 text-xs text-muted-foreground">
          В файле учитываются только статусы и уровни упаковки.
        </p>
        <DropdownMenuSeparator />
        {formats.isPending ? (
          <DropdownMenuItem disabled>Загрузка форматов…</DropdownMenuItem>
        ) : !options.length ? (
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              void formats.refetch();
            }}
          >
            Загрузить форматы повторно
          </DropdownMenuItem>
        ) : (
          options.map(([key, value]) => (
            <DropdownMenuItem
              key={key}
              onSelect={() => download.mutate({ format: Number(key), extension: value.name })}
            >
              {value.description || value.name}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function CodesTab({
  jobId,
  canViewPackages,
  canExport,
}: {
  jobId: number;
  canViewPackages: boolean;
  canExport: boolean;
}) {
  const inn = useSelectedInn();
  if (!inn) {
    return (
      <p className="app-surface p-8 text-center text-sm text-muted-foreground">
        Выберите организацию, чтобы посмотреть коды задания.
      </p>
    );
  }
  return (
    <MarkingCodes
      key={`${jobId}:${inn}`}
      inn={inn}
      jobId={jobId}
      canViewPackages={canViewPackages}
      renderExportButton={
        canExport
          ? (filters) => <ExportCodesButton jobId={jobId} inn={inn} filters={filters} />
          : undefined
      }
    />
  );
}
