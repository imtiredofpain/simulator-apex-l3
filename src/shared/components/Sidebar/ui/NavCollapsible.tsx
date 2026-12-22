import { NavDisclosure } from './NavDisclosure';
import { NavigationLink } from './NavigationLink';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@shared/components/ui/dropdown-menu';
import {
  SidebarMenu, SidebarMenuButton, SidebarMenuSub, SidebarMenuSubItem,
  SidebarMenuSubButton, SidebarMenuItem,
} from '@shared/components/ui/sidebar';
import type { SidebarGroupItem } from '@shared/navigation/types';
import { useLocation } from 'react-router-dom';

export function NavCollapsible({ isOpen, routes, initiallyOpen = false }: {
  isOpen: boolean;
  initiallyOpen?: boolean;
  routes: readonly SidebarGroupItem[];
}) {
  const { pathname } = useLocation();
  const isPathActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  return routes.map(({ title, icon: Icon, children }) => {
    const active = children.some(child => isPathActive(child.to));
    if (!isOpen) {
      return (
        <SidebarMenu key={title}>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  aria-label={title}
                  tooltip={{ children: title, hidden: false, sideOffset: 12 }}
                  isActive={active}
                  className="nav-item"
                >
                  {Icon && <Icon className="size-[18px]!" />}
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="start" sideOffset={12}>
                {children.map(child => (
                  <DropdownMenuItem asChild key={child.to}>
                    <NavigationLink to={child.to}>
                      {child.icon && <child.icon />}
                      {child.title}
                    </NavigationLink>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      );
    }

    return (
      <NavDisclosure key={title} title={title} icon={Icon} active={active} initiallyOpen={initiallyOpen}>
        <SidebarMenuSub>
          {children.map(child => {
            const selected = isPathActive(child.to);
            return (
              <SidebarMenuSubItem key={child.to}>
                <SidebarMenuSubButton asChild isActive={selected} className="h-9 rounded-md">
                  <NavigationLink to={child.to} aria-current={selected ? 'page' : undefined}>
                    {child.icon && <child.icon />}
                    <span>{child.title}</span>
                  </NavigationLink>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            );
          })}
        </SidebarMenuSub>
      </NavDisclosure>
    );
  });
}
