import {
  Building2, ChartColumn, ClipboardList, CodeXml, Cpu, Factory, Files,
  History, KeyRound, Layers3, LayoutDashboard, Logs, Package, ScanLine, ShoppingBasket, SlidersHorizontal, Users,
  type LucideIcon,
} from 'lucide-react';
import { PATHS } from './pathRoute';

export const sectionIcons: Record<string, LucideIcon> = {
  [PATHS.dashboard]: LayoutDashboard,
  [PATHS.tasks.main]: ClipboardList,
  [PATHS.codeGeneration.main]: CodeXml,
  [PATHS.packs.main]: ScanLine,
  [PATHS.packs.stats]: ChartColumn,
  [PATHS.packages.main]: Package,
  [PATHS.materials.main]: Layers3,
  [PATHS.products.main]: ShoppingBasket,
  [PATHS.apiLogs.main]: Logs,
  [PATHS.externalApiClients.main]: KeyRound,
  [PATHS.appSettings.main]: SlidersHorizontal,
  [PATHS.auditLogs.main]: History,
  [PATHS.organizations.main]: Building2,
  [PATHS.controlModules.main]: Cpu,
  [PATHS.lines.main]: Factory,
  [PATHS.reports.main]: Files,
  [PATHS.users]: Users,
};
