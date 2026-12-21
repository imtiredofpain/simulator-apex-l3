import {
  OverviewIcon,
  TasksIcon,
  GenerateIcon,
  ScannerIcon,
  PackageIcon,
  LogIcon,
  AuditIcon,
  ControlsIcon,
  StackIcon,
  ReportsIcon,
} from "@shared/components/Sidebar/ui/MenuIcons";
import { sectionIcons } from "./sectionIcons";
import type {
  SidebarGroupComponentItem,
  SidebarGroupItem,
  SidebarSimpleItem,
} from "@shared/navigation/types";
import { PATHS } from "./pathRoute";
import { ReportsSideBarList } from "@features/Reports";

export const sidebarMenuConfig: {
  simple: SidebarSimpleItem[];
  groups?: SidebarGroupItem[];
  async?: SidebarGroupComponentItem[];
} = {
  simple: [
    {
      title: "Обзор",
      icon: OverviewIcon,
      to: PATHS.dashboard,
    },
    {
      title: "Задания",
      icon: TasksIcon,
      to: PATHS.tasks.main,
    },
    {
      title: "Генерация кодов",
      icon: GenerateIcon,
      to: PATHS.codeGeneration.main,
    },
    {
      title: "Коды маркировки",
      icon: ScannerIcon,
      to: PATHS.packs.main,
    },
    {
      title: "Упаковки",
      icon: PackageIcon,
      to: PATHS.packages.main,
    },
    {
      title: "Журнал API",
      icon: LogIcon,
      to: PATHS.apiLogs.main,
    },
    {
      title: "Журнал действий",
      icon: AuditIcon,
      to: PATHS.auditLogs.main,
    },
  ],
  groups: [
    {
      title: "Конфигурация",
      icon: ControlsIcon,
      children: [
        {
          title: "Организация",
          icon: sectionIcons[PATHS.organizations.main],
          to: PATHS.organizations.main,
        },
        {
          title: "Модули управления",
          icon: sectionIcons[PATHS.controlModules.main],
          to: PATHS.controlModules.main,
        },
        {
          title: "Линии",
          icon: sectionIcons[PATHS.lines.main],
          to: PATHS.lines.main,
        },
      ],
    },
    {
      title: "Пакеты",
      icon: StackIcon,
      children: [
        {
          title: "Статистика",
          icon: sectionIcons[PATHS.packs.stats],
          to: PATHS.packs.stats,
        },
      ],
    },
  ],
  async: [
    {
      title: "Отчёты",
      icon: ReportsIcon,
      to: PATHS.reports.main,
      component: ReportsSideBarList,
    },
  ],
} as const;
