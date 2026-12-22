import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { endpoints, http } from "@shared/api/endpoints";
import extractApiError from "@shared/api/extractApiError";
import { Button } from "@shared/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@shared/components/ui/tooltip";
import type { JobDocumentItem } from "../admin/types";
import { retryDisabledReason } from "../models/documentRetry";

export default function RetryDocumentButton({ item, jobId }: { item: JobDocumentItem; jobId: number }) {
  const cache = useQueryClient();
  const number = item.documentNumber || item.id;
  const mutationKey = [...endpoints.documents.retry.__tags, item.id];
  const pending = useIsMutating({ mutationKey }) > 0;
  const reason = retryDisabledReason(item);
  const retry = useMutation({
    mutationKey,
    retry: false,
    mutationFn: () => endpoints.documents.retry.call<void>(http, { params: { id: item.id } }),
    onSuccess: async () => {
      toast.success(`Документ ${number} поставлен в очередь на повторную обработку`);
      await Promise.all([
        cache.invalidateQueries({ queryKey: [...endpoints.adminJobs.documents.__tags, jobId] }),
        cache.invalidateQueries({ queryKey: [...endpoints.adminJobs.byId.__tags, jobId] }),
      ]);
    },
    onError: (error) => {
      toast.error(`Не удалось повторить обработку документа ${number}`, {
        description: extractApiError(error).message,
      });
    },
  });

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex justify-self-end">
          <Button type="button" variant="outline" size="sm"
            className="sm:max-lg:w-8 sm:max-lg:px-0"
            aria-label={`Повторить обработку документа ${number}`}
            aria-busy={pending} disabled={pending || !!reason}
            onClick={() => retry.mutate()}>
            {pending ? <Loader2 className="animate-spin" /> : <RotateCw />}
            <span className="sm:max-lg:hidden">Повторить</span>
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent sideOffset={5}>
        {pending ? "Ставим в очередь…" : reason ?? "Снять задержку и повторить обработку документа"}
      </TooltipContent>
    </Tooltip>
  );
}
