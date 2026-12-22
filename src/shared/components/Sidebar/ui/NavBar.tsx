import { PATHS } from '@shared/config/pathRoute';
import {
  SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from '@shared/components/ui/sidebar';
import type { SidebarSimpleItem } from '@shared/navigation/types';
import { useLocation } from 'react-router-dom';
import { NavigationLink } from './NavigationLink';

function NavBar({ isOpen, routes }: {
  isOpen: boolean;
  routes: readonly SidebarSimpleItem[];
}) {
  const { pathname } = useLocation();

  return (
    <SidebarMenu>
      {routes.map(({ to, title, icon: Icon }) => {
        const isActive = pathname === to ||
          (pathname.startsWith(`${to}/`) && pathname !== PATHS.packs.stats);
        return (
          <SidebarMenuItem key={to}>
            <SidebarMenuButton
              tooltip={isOpen ? undefined : { children: title, hidden: false, sideOffset: 12 }}
              asChild
              isActive={isActive}
              className="nav-item"
            >
              <NavigationLink to={to} aria-label={title} aria-current={isActive ? 'page' : undefined}>
                {Icon && <Icon className="size-[18px]!" />}
                {isOpen && <span>{title}</span>}
              </NavigationLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

export default NavBar;
