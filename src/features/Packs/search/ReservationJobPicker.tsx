import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Hash } from "lucide-react";
import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import type { TaskDto } from "@features/Tasks/types";
import type { ApiPagedEnvelope } from "@shared/api/contracts";
import { endpoints, http } from "@shared/api/endpoints";
import { usePermissions } from "@shared/api/hooks/usePermissions";
import { Button } from "@shared/components/ui/button";
import { Command, CommandInput, CommandItem, CommandList } from "@shared/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/components/ui/popover";
import { useDebouncedValue } from "@shared/hooks/useDebouncedValue";
import { PageControls } from "../details/components";
import { parseJobId } from "./model";

type Job = Pick<TaskDto, "id" | "jobNumber">;

function JobOptions({ jobId, onSelect }: { jobId: string; onSelect: (job?: Job) => void }) {
  const inn = useSelectedInn();
  const access = usePermissions();
  const canList = access.data?.has("Jobs.View") ?? false;
  const [text, setText] = useState("");
  const [page, setPage] = useState(1);
  const term = text.trim();
  const search = useDebouncedValue(term, 350);
  const waiting = search !== term;
  const directId = parseJobId(term);
  // SearchQuery ищет по номеру, но не по ID. Ввод #42 сразу задаёт точный фильтр.
  const byIdOnly = /^#\d*$/.test(term);
  const source = endpoints.tasks.list;
  const list = useQuery({
    queryKey: [...source.__tags, "reservation", inn, search, page],
    enabled: canList && Boolean(inn) && !waiting && !byIdOnly,
    queryFn: async ({ signal }) => {
      const { data } = await http.get<ApiPagedEnvelope<Job[]>>(
        source.url({}, { Page: page, Size: 25, SearchQuery: search || undefined }),
        { headers: { Inn: inn }, signal },
      );
      return {
        jobs: data.data.map(({ id, jobNumber }) => ({ id, jobNumber })),
        pagination: data.pagination,
      };
    },
    staleTime: 30_000,
    retry: false,
  });
  const results = !waiting && canList && !byIdOnly ? list.data : undefined;
  const matchingId = results?.jobs.find((job) => job.id === directId);
  const pagination = results?.pagination;
  const loading = access.isPending || (canList && !byIdOnly && (waiting || list.isPending));
  const failed = canList && !byIdOnly && !waiting && list.isError;
  const hint = canList || access.isPending ? "Номер или ID задания" : "ID задания";

  return (
    <>
      <Command shouldFilter={false} label="Поиск задания">
        <CommandInput
          placeholder={hint}
          aria-label={hint}
          value={text}
          onValueChange={(value) => {
            setText(value);
            setPage(1);
          }}
        />
        <CommandList className="max-h-60 p-1">
          {!term && (
            <CommandItem value="all" onSelect={() => onSelect()}>
              <Check className={jobId ? "opacity-0" : ""} />
              Все задания
            </CommandItem>
          )}
          {directId && (
            <CommandItem
              value={`id-${directId}`}
              onSelect={() => onSelect(matchingId ?? { id: directId, jobNumber: "" })}
            >
              <Hash className="text-muted-foreground" />
              <span className="truncate">
                {matchingId ? matchingId.jobNumber : "Показать коды задания"} #{directId}
              </span>
            </CommandItem>
          )}
          {results?.jobs.map(
            (job) =>
              job.id !== directId && (
                <CommandItem key={job.id} value={String(job.id)} onSelect={() => onSelect(job)}>
                  <Check className={job.id === Number(jobId) ? "" : "opacity-0"} />
                  <span className="truncate">{job.jobNumber}</span>
                  <span className="ml-auto text-xs text-muted-foreground">#{job.id}</span>
                </CommandItem>
              ),
          )}
          {loading && (
            <p role="status" className="p-3 text-sm text-muted-foreground">
              Поиск…
            </p>
          )}
          {!loading && !failed && !directId && !results?.jobs.length && (
            <p role="status" className="p-3 text-sm text-muted-foreground">
              {byIdOnly || !canList ? "Введите числовой ID задания." : "Задания не найдены."}
            </p>
          )}
        </CommandList>
      </Command>
      {failed && (
        <div role="alert" className="px-3 py-2 text-sm text-muted-foreground">
          Не удалось загрузить список. Можно ввести ID задания.
          <Button type="button" variant="link" size="sm" onClick={() => void list.refetch()}>
            Повторить
          </Button>
        </div>
      )}
      {pagination && pagination.pages > 1 && (
        <PageControls
          page={page}
          hasNext={page < pagination.pages}
          busy={list.isFetching}
          onChange={setPage}
        />
      )}
    </>
  );
}

export function ReservationJobPicker({
  jobId,
  onChange,
}: {
  jobId: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Job>();
  const jobNumber = selected?.id === Number(jobId) ? selected.jobNumber : "";
  const caption = jobId ? `${jobNumber || "Задание"} #${jobId}` : "Все задания";

  return (
    <div className="reveal flex min-w-0 flex-col gap-1.5 text-sm">
      <span className="text-muted-foreground">Задание</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            aria-label="Задание"
            aria-description={caption}
            title={caption}
            className="w-full justify-between px-3 font-normal"
          >
            <span className="truncate">{caption}</span>
            <ChevronsUpDown className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          collisionPadding={12}
          className="w-[max(21rem,var(--radix-popover-trigger-width))] max-w-[92vw] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-0"
        >
          <JobOptions
            jobId={jobId}
            onSelect={(job) => {
              setSelected(job);
              onChange(job ? String(job.id) : "");
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
