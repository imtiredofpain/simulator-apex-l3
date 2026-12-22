import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { selectEnabled, usePowerSavingStore } from "@shared/processes/power-saving/model/store";
import { useEffect, useMemo } from "react";
import { createMenuReactions } from "./menuReactions";
import { NavSelection } from "./NavSelection";
import { WorkspaceTools } from "./WorkspaceTools";
import platform from "platform";
import { Sidebar, SidebarContent, SidebarGroup, useSidebar } from "@shared/components/ui/sidebar";
import { useIsFullscreen } from "@shared/hooks/useIsFullscreen";
import { sidebarMenuConfig } from "@shared/config/sidebarMenu";
import { useLocation } from "react-router-dom";
import { PATHS } from "@shared/config/pathRoute";
import { usePermissions } from "@shared/api/hooks/usePermissions";
import { SidebarActions, UserProfile } from "./Footer";
import { NavCollapsible } from "./NavCollapsible";
import NavBar from "./NavBar";
import { NavCollapsibleAsync } from "./NavCollapsibleAsync";

function Sections({ expanded }: { expanded: boolean }) {
  const { simple, logs, groups, async: reports } = sidebarMenuConfig;
  const access = usePermissions();
  const { pathname } = useLocation();
  const visibleLogs = access.data?.has("Audit.View")
    ? logs
    : { ...logs, children: logs.children.filter(({ to }) => to !== PATHS.auditLogs.main) };
  return (
    <SidebarContent className="relative isolate gap-0">
      {expanded && <NavSelection />}
      <SidebarGroup className="gap-1 p-0">
        {expanded && <p className="nav-section">Рабочая область</p>}
        <NavBar isOpen={expanded} routes={simple} />
        <NavCollapsible isOpen={expanded} routes={[visibleLogs]} initiallyOpen={pathname === PATHS.auditLogs.main} />
      </SidebarGroup>
      <SidebarGroup className="nav-management gap-1 p-0">
        {expanded && <p className="nav-section">Управление</p>}
        {groups && <NavCollapsible isOpen={expanded} routes={groups} />}
        {reports && <NavCollapsibleAsync isOpen={expanded} routes={reports} />}
      </SidebarGroup>
    </SidebarContent>
  );
}

function ExpandedMenu({ instant }: { instant: boolean }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const present = useIsPresent();
  return (
    <motion.nav
      className="apex-nav"
      aria-label="Основная навигация"
      inert={!present}
      initial={{ opacity: 0, x: -5 }}
      animate={{
        opacity: 1,
        x: 0,
        transition: { duration: instant ? 0 : 0.26, ease: [0.32, 0, 0.22, 1] },
      }}
      exit={{ opacity: 0, x: -5, transition: { duration: instant ? 0 : 0.18, ease: "easeInOut" } }}
      onClick={(event) => {
        if (isMobile && (event.target as Element).closest("a[href]")) setOpenMobile(false);
      }}
    >
      <div className="nav-wordmark">
        {isMobile && <img src={`${import.meta.env.BASE_URL}apex_icon.svg`} alt="" className="size-6" />}
        Apex <span>L3</span>
      </div>
      <UserProfile />
      <Sections expanded />
      {isMobile && <SidebarActions />}
    </motion.nav>
  );
}

function CompactMenu({ instant }: { instant: boolean }) {
  const present = useIsPresent();
  return (
    <motion.div
      className="w-full shrink-0 overflow-hidden"
      inert={!present}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: instant ? 0 : 0.28, ease: [0.32, 0, 0.22, 1] }}
    >
      <Sections expanded={false} />
    </motion.div>
  );
}

export function AppSidebar() {
  const { open, isMobile } = useSidebar();
  const reactions = useMemo(() => createMenuReactions(), []);
  useEffect(() => reactions.cancel, [reactions]);
  const reduceMotion = useReducedMotion();
  const powerSaving = usePowerSavingStore(selectEnabled);
  const instant = Boolean(reduceMotion || powerSaving || isMobile);
  const isFullscreen = useIsFullscreen();
  const inset = /os x|mac/i.test(platform.os?.family ?? "") && !isFullscreen;

  return (
    <Sidebar collapsible="icon" className="app-sidebar border-0!">
      <div {...reactions.handlers} className="flex h-full min-h-0" style={{ paddingTop: inset ? 28 : 0 }}>
        {!isMobile && (
          <nav className="apex-rail" aria-label={open ? "Управление окном" : "Основная навигация"}>
            <div className="rail-track">
              <div className="rail-brand">
                <img src={`${import.meta.env.BASE_URL}apex_icon.svg`} alt={open ? "" : "Apex L3"} className="size-7" />
              </div>
              <WorkspaceTools />
              <AnimatePresence initial={false}>
                {!open && <CompactMenu instant={instant} />}
              </AnimatePresence>
            </div>
            {open && (
              <span className="rail-caption" aria-hidden="true">
                Apex L3
              </span>
            )}
            <SidebarActions compact />
          </nav>
        )}
        <AnimatePresence initial={false}>
          {(isMobile || open) && <ExpandedMenu instant={instant} />}
        </AnimatePresence>
      </div>
    </Sidebar>
  );
}
