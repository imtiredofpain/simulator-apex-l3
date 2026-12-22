import {
  OverviewIcon,
  TasksIcon,
  GenerateIcon,
  ScannerIcon,
  PackageIcon,
  LogIcon,
  AuditIcon,
  ControlsIcon,
  ReportsIcon,
} from "@shared/components/Sidebar/ui/MenuIcons";
import { BookOpen, ShieldCheck } from "lucide-react";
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
  logs: SidebarGroupItem;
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
  ],
  logs: {
    title: "Журналы",
    icon: BookOpen,
    children: [
      { title: "Журнал API", icon: LogIcon, to: PATHS.apiLogs.main },
      { title: "Журнал действий", icon: AuditIcon, to: PATHS.auditLogs.main },
    ],
  },
  groups: [
    {
      title: "Администрирование",
      icon: ShieldCheck,
      children: [
        {
          title: "API-клиенты",
          icon: sectionIcons[PATHS.externalApiClients.main],
          to: PATHS.externalApiClients.main,
        },
        {
          title: "Настройки L3",
          icon: sectionIcons[PATHS.appSettings.main],
          to: PATHS.appSettings.main,
        },
      ],
    },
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
