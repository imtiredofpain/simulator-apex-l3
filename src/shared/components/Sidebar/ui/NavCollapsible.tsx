import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from '@shared/components/ui/collapsible';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@shared/components/ui/dropdown-menu';
import {
  SidebarMenu, SidebarMenuButton, SidebarMenuSub, SidebarMenuSubItem,
  SidebarMenuSubButton, SidebarMenuItem,
} from '@shared/components/ui/sidebar';
import type { SidebarGroupItem } from '@shared/navigation/types';
import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export function NavCollapsible({ isOpen, routes }: {
  isOpen: boolean;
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
                    <Link to={child.to}>
                      {child.icon && <child.icon />}
                      {child.title}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      );
    }

    return (
      <SidebarMenu key={title}>
        <Collapsible asChild defaultOpen={active} className="group/collapsible">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton isActive={active} className="nav-item">
                {Icon && <Icon className="size-[18px]!" />}
                <span>{title}</span>
                <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {children.map(child => (
                  <SidebarMenuSubItem key={child.to}>
                    <SidebarMenuSubButton asChild isActive={isPathActive(child.to)} className="h-9 rounded-md">
                      <Link to={child.to}>
                        {child.icon && <child.icon />}
                        <span>{child.title}</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      </SidebarMenu>
    );
  });
}
