import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@shared/components/ui/collapsible';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@shared/components/ui/sidebar';
import type { SidebarGroupComponentItem } from '@shared/navigation/types';
import { ChevronRight } from 'lucide-react';
import NavBar from './NavBar';
import { useLocation } from 'react-router-dom';

export function NavCollapsibleAsync({
  isOpen,
  routes,
}: {
  isOpen: boolean;
  routes: readonly SidebarGroupComponentItem[];
}) {
  const location = useLocation();

  return routes.map((route) => {
    const Component = route.component;
    const isActive =
      location.pathname === route.to || location.pathname.startsWith(`${route.to}/`);
    if (!isOpen) return <NavBar key={route.title} isOpen={false} routes={[route]} />;
    return (
      <SidebarMenu key={route.title}>
        <Collapsible
          key={route.title + route.order}
          asChild
          defaultOpen={isActive}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton
                tooltip={route.title}
                size="md"
                isActive={isActive}
                className="nav-item"
              >
                {route.icon && <route.icon className="size-[18px]!" />}
                <span>{route.title}</span>
                <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Component isOpen={isOpen} />
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      </SidebarMenu>
    );
  });
}
