import { useLocation, useSearchParams } from "react-router-dom";
import { usePermissions } from "@shared/api/hooks/usePermissions";
import CodesTab from "./CodesTab";
import DocumentsTab from "./DocumentsTab";
import PackagingTab from "./PackagingTab";
import { OverviewTab, SettingsTab } from "./TaskSummaryTabs";
import {
  FileJson,
  FileText,
  GitBranch,
  Info,
  Package,
  ScanBarcode,
  Settings2,
} from "lucide-react";
import { Badge } from "@shared/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@shared/components/ui/tabs";
import JobPackGraph from "@features/Packs/graph/JobPackGraph";
import type {
  AdminJobActionInfo,
  AdminJobDto,
  AdminJobStatusDetails,
} from "../admin/types";

interface TaskDetailsProps {
  job: AdminJobDto;
  statusDetails: AdminJobStatusDetails;
  actionAvailability: Record<string, AdminJobActionInfo>;
  statusLabel: string;
}

function TaskDetails({
  job,
  statusDetails,
  actionAvailability,
  statusLabel,
}: TaskDetailsProps) {
  const description = statusDetails.description?.trim();
  const documentCount = job.documents?.length ?? 0;
  const { data: permissions } = usePermissions();
  const canViewCodes = permissions?.has("Packs.View") ?? false;
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const tab = params.get("tab") ?? "overview";
  const allowedTabs = ["overview", "settings", "packaging", "documents", "pack-graph", "raw"];
  if (canViewCodes) allowedTabs.push("codes");

  return (
    <Tabs
      className="w-full min-w-0"
      value={allowedTabs.includes(tab) ? tab : "overview"}
      onValueChange={(value) => {
        const next = new URLSearchParams(params);
        if (value === "overview") next.delete("tab");
        else next.set("tab", value);
        setParams(next, { replace: true, state: location.state });
      }}
    >
      <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted/50 p-1 xl:max-2xl:[&>button]:px-2">
        <TabsTrigger value="overview" className="flex-none px-3">
          <Info />
          Обзор
        </TabsTrigger>
        <TabsTrigger value="settings" className="flex-none px-3">
          <Settings2 />
          Настройки
        </TabsTrigger>
        <TabsTrigger value="packaging" className="flex-none px-3">
          <Package />
          Упаковка и счётчики
        </TabsTrigger>
        <TabsTrigger value="documents" className="flex-none px-3">
          <FileText />
          Документы
          <Badge variant="outline" className="ml-1 px-1.5 py-0 text-[10px]">
            {documentCount}
          </Badge>
        </TabsTrigger>
        {canViewCodes && (
          <TabsTrigger value="codes" className="flex-none px-3">
            <ScanBarcode />
            Коды
          </TabsTrigger>
        )}
        <TabsTrigger value="pack-graph" className="flex-none px-3">
          <GitBranch />
          Связи пакетов
        </TabsTrigger>
        <TabsTrigger value="raw" className="flex-none px-3">
          <FileJson />
          Исходные данные
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-2">
        <OverviewTab
          job={job}
          description={description === statusLabel ? undefined : description}
        />
      </TabsContent>
      <TabsContent value="settings" tabTitle="Настройки" className="mt-2">
        <SettingsTab job={job} />
      </TabsContent>
      <TabsContent value="packaging" tabTitle="Упаковка и счётчики" className="mt-2">
        <PackagingTab key={job.id} job={job} />
      </TabsContent>
      <TabsContent value="documents" tabTitle="Документы" className="mt-2">
        <DocumentsTab key={job.id} jobId={job.id} documents={job.documents} />
      </TabsContent>
      {canViewCodes && (
        <TabsContent value="codes" tabTitle="Коды" className="mt-2 min-w-0">
          <CodesTab
            jobId={job.id}
            canViewPackages={permissions?.has("Packages.View") ?? false}
            canExport={permissions?.has("Jobs.View") ?? false}
          />
        </TabsContent>
      )}
      <TabsContent value="pack-graph" tabTitle="Связи пакетов" className="mt-2">
        <JobPackGraph jobId={job.id} />
      </TabsContent>
      <TabsContent value="raw" tabTitle="Исходные данные" className="mt-2">
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-muted/15">
          <div className="border-b border-border/70 px-4 py-3">
            <div className="font-medium">Полный ответ API</div>
            <div className="text-sm text-muted-foreground">
              Задание, доступность действий и детальное состояние статуса
            </div>
          </div>
          <pre className="max-h-[70vh] overflow-auto p-4 text-xs leading-relaxed">
            {JSON.stringify(
              {
                job,
                actions: actionAvailability,
                jobStatusDetails: statusDetails,
              },
              null,
              2,
            )}
          </pre>
        </div>
      </TabsContent>
    </Tabs>
  );
}

export default TaskDetails;
